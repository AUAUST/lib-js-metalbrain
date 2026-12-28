import { spawnSync } from "node:child_process";

import { afterEach, expect, test, vi } from "vitest";

import { program } from "@auaust/extendo";
import { captureProgram } from "@auaust/extendo/testing";

import { binaryTimeout } from "#tests/helpers/binaryTimeout.ts";
import { bindMetalbrain } from "#tests/helpers/bindMetalbrain.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { getExecutable } from "#tests/helpers/getExecutable.ts";
import { readHookOutput } from "#tests/helpers/readHookOutput.ts";
import { writeStdin } from "#tests/helpers/writeStdin.ts";

const metalbrain = bindMetalbrain();

afterEach(() => {
  process.exitCode = undefined;
  vi.restoreAllMocks();
  vi.doUnmock("#tools/planning/agents/operations/checkAgentDispatch.ts");
});

function runGuard(input: string, cwd?: string) {
  return spawnSync(
    process.execPath,
    [
      getExecutable("metalbrain"),
      "hook",
      "claude",
      "PreToolUse",
      "guardToolUse",
    ],
    {
      cwd,
      input,
      encoding: "utf-8",
    },
  );
}

test(
  "an invalid payload opens with a message carried as context too",
  { timeout: binaryTimeout },
  () => {
    for (const input of [
      "{",
      "{}",
      '{"tool_name":"Bash","tool_input":{"command":1}}',
    ]) {
      const result = runGuard(input);

      expect(result.status, result.stderr).toBe(0);

      const output = readHookOutput(result.stdout);

      expect(output.systemMessage).toMatch(
        /^metalbrain hook claude PreToolUse guardToolUse: the checks/v,
      );

      expect(output.hookSpecificOutput).toEqual({
        hookEventName: "PreToolUse",
        additionalContext: output.systemMessage,
      });
    }
  },
);

test(
  "an invalid consumer config opens with a message",
  { timeout: binaryTimeout },
  () => {
    const project = createTemporaryProject({
      "package.json": '{"type":"module"}',
      ".config/metalbrain.mjs": "export default { unknown: true };",
    });

    const result = runGuard(
      JSON.stringify({
        cwd: project.root,
        tool_name: "Agent",
        tool_input: { subagent_type: "worker", prompt: "Issue: o/r#1" },
      }),
      project.root,
    );

    expect(result.status, result.stderr).toBe(0);
    expect(readHookOutput(result.stdout).systemMessage).toContain("Invalid");
  },
);

test("a dispatch guard failing to load lets the agent go on", async () => {
  vi.doMock("#tools/planning/agents/operations/checkAgentDispatch.ts", () => {
    throw new Error("guard failed to load");
  });

  writeStdin(
    JSON.stringify({
      cwd: process.cwd(),
      tool_name: "Agent",
      tool_input: { subagent_type: "worker", prompt: "Issue: o/r#1" },
    }),
  );

  const { output, exitCode } = await captureProgram(
    program({ root: metalbrain }),
    ["hook", "claude", "PreToolUse", "guardToolUse"],
  );

  expect(exitCode).toBe(0);

  expect(output).toContain(
    "the checks needing what failed are off: `issueDispatch` (planning): ",
  );
});
