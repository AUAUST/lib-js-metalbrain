import { expect, test } from "vitest";

import { binaryTimeout } from "#tests/helpers/binaryTimeout.ts";
import { createHookedProject } from "#tests/helpers/createHookedProject.ts";
import { hookCalls } from "#tests/helpers/hookCalls.ts";
import { runExecutable } from "#tests/helpers/runExecutable.ts";

const edit = {
  tool_name: "Edit",
  tool_input: { file_path: "package.json" },
};

const sleep = `
  import { execFile } from "node:child_process";
  import { promisify } from "node:util";

  function sleep() {
    return promisify(execFile)("sleep", ["3"]);
  }
`;

const slowConfig = `
  ${sleep}
  import { host } from "./host.mjs";

  await sleep();

  export default { host };
`;

const slowHost = `
  ${sleep}

  export const host = {
    async lintEdit() {
      await sleep();

      return "lint says no";
    },
  };
`;

test(
  "tells the user of a slow hook, and shows where its time and that of each check went",
  () => {
    const project = createHookedProject();

    project.write(".config/metalbrain.mjs", slowConfig);
    project.write(".config/host.mjs", slowHost);

    const slow = project.trace(["PostToolUse", "lintEdit"], edit);

    const output = JSON.parse(slow.stdout) as Record<string, unknown>;

    expect(output.systemMessage).toMatch(
      /^metalbrain's lintEdit hook held the agent \d+\.\d s, the host's checks aside, /v,
    );

    expect(output.hookSpecificOutput).toStrictEqual({
      hookEventName: "PostToolUse",
      additionalContext: "lint says no",
    });

    project.trace(hookCalls.guard, hookCalls.runs("ls"));

    project.trace(hookCalls.guard, {
      tool_name: "SendMessage",
      tool_input: { to: "agent" },
    });

    project.trace(hookCalls.limit, hookCalls.prints("x".repeat(20)));

    const file = ".ai/stats/session/main.hooks.jsonl";

    const [call, quick] = project
      .read(file)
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

    const { answers: _answers, ...former } = call ?? {};

    project.write(
      ".ai/stats/former/main.hooks.jsonl",
      `${JSON.stringify(former)}\n`,
    );

    project.write(
      "transcript.jsonl",
      `${JSON.stringify({
        attachment: {
          type: "hook_success",
          toolUseID: "call",
          command: "metalbrain hook claude PreToolUse guardToolUse",
          durationMs: 600_000,
        },
      })}\n`,
    );

    function show(...args: readonly string[]): string {
      const shown = runExecutable(project.root, [
        "metalbrain",
        "agents",
        "hooks",
        ...args,
      ]);

      expect(shown.status, shown.output).toBe(0);

      return shown.stdout;
    }

    const shown = show("session");

    expect(shown).toMatch(
      /PostToolUse lintEdit \| Edit \| answered .* not measured .* sleep \d{4,}, sleep \d{4,} \|/v,
    );

    expect(shown).toMatch(/PreToolUse guardToolUse .* 5\d{5} \|/v);

    expect(shown).toMatch(
      /PostToolUse lintEdit \| lint \| host \| answered \| \d{4,} \|.* \d{4,} \|\n/v,
    );

    expect(shown).toMatch(
      /PreToolUse guardToolUse \| agentResume \| core \| silent \| \d+ \|/v,
    );

    expect(shown).toMatch(
      /PostToolUse limitOutput \| outputLimit \| core \| answered \| \d+ \|/v,
    );

    const formerly = show("former");

    expect(formerly).toContain("PostToolUse lintEdit");
    expect(formerly).not.toContain("Checks");

    const [calls = "", checks = ""] = show("--all").split("Slowest checks");

    expect(calls).toMatch(/\| PostToolUse lintEdit \| [^\|]+ \| 2 \|/v);
    expect(checks.match(/\| (?:host|core) \|/gv)).toHaveLength(3);
    expect(checks.indexOf("lint |")).toBeLessThan(checks.indexOf("| core |"));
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
