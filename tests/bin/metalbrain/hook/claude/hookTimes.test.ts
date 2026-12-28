import { expect, test } from "vitest";

import { binaryTimeout } from "#tests/helpers/binaryTimeout.ts";
import { createHookedProject } from "#tests/helpers/createHookedProject.ts";
import { hookCalls } from "#tests/helpers/hookCalls.ts";
import { runExecutable } from "#tests/helpers/runExecutable.ts";

const edit = {
  tool_name: "Edit",
  tool_input: { file_path: "package.json" },
};

const slowHost = `
  import { execFile } from "node:child_process";
  import { promisify } from "node:util";

  export const host = {
    async lintEdit() {
      await promisify(execFile)("sleep", ["1.1"]);

      return "lint says no";
    },
  };
`;

test(
  "tells the user once of a slow hook, and shows where its time went",
  () => {
    const project = createHookedProject();

    project.write(".config/host.mjs", slowHost);

    const first = project.trace(["PostToolUse", "lintEdit"], edit);

    const output = JSON.parse(first.stdout) as Record<string, unknown>;

    expect(output.systemMessage).toMatch(
      /^metalbrain's lintEdit hook held the agent \d\.\d s, 1\.\d s of it for sleep: `pnpm metalbrain agents hooks session`/v,
    );

    expect(output.hookSpecificOutput).toStrictEqual({
      hookEventName: "PostToolUse",
      additionalContext: "lint says no",
    });

    const second = project.trace(["PostToolUse", "lintEdit"], edit);

    expect(second.stdout).not.toContain("systemMessage");

    project.trace(hookCalls.guard, hookCalls.runs("ls"));

    const [call, , quick] = project
      .read(".ai/stats/session/main.hooks.jsonl")
      .trim()
      .split("\n")
      .map((line) => {
        return JSON.parse(line) as Record<string, unknown>;
      });

    expect(call).toMatchObject({
      event: "PostToolUse",
      check: "lintEdit",
      tool: "Edit",
      toolUse: "call",
      outcome: "answered",
      notified: "sleep",
    });

    expect(quick).toMatchObject({
      check: "guardToolUse",
      outcome: "silent",
      parts: {
        config: 0,
        host: 0,
        external: 0,
      },
    });

    project.write(
      "transcript.jsonl",
      `${JSON.stringify({
        attachment: {
          type: "hook_success",
          toolUseID: "call",
          command: "metalbrain hook claude PreToolUse guardToolUse",
          durationMs: 60_000,
        },
      })}\n`,
    );

    const shown = runExecutable(project.root, [
      "metalbrain",
      "agents",
      "hooks",
      "session",
    ]);

    expect(shown.status, shown.output).toBe(0);

    expect(shown.stdout).toMatch(
      /PostToolUse lintEdit \| Edit \| answered .* not measured .* sleep 1\d{3} \| sleep \|/v,
    );

    expect(shown.stdout).toMatch(/PreToolUse guardToolUse .* 5\d{4} \|/v);

    const slowest = runExecutable(project.root, [
      "metalbrain",
      "agents",
      "hooks",
      "--all",
    ]);

    expect(slowest.stdout).toMatch(/\| PostToolUse lintEdit \| sleep \| 2 \|/v);
  },
  binaryTimeout,
);

test(
  "keeps a hook's answer when its times cannot be written",
  () => {
    const project = createHookedProject();

    project.write(".ai/stats", "a file where the directory goes");

    const run = project.trace(
      hookCalls.limit,
      hookCalls.prints("x".repeat(20)),
    );

    expect(run.status, run.stderr).toBe(0);
    expect(run.stdout).toContain("additionalContext");
  },
  binaryTimeout,
);
