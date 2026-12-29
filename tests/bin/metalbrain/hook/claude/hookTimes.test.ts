import { expect, test, vi } from "vitest";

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

const recordsFile = ".ai/stats/session/main.hooks.jsonl";

test(
  "tells the user of a slow hook, and records each check it ran",
  () => {
    const project = createHookedProject();

    project.write(".config/metalbrain.mjs", slowConfig);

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

    const [call, quick, resume, limit] = project
      .read(recordsFile)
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
      externals: [
        {
          name: "sleep",
        },
      ],
      answers: [
        {
          name: "lint",
          owner: "host",
          outcome: "answered",
        },
      ],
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

    expect(quick).not.toHaveProperty("answers");

    expect(resume).toMatchObject({
      answers: [
        {
          name: "agentResume",
          owner: "core",
          outcome: "silent",
        },
      ],
    });

    expect(limit).toMatchObject({
      answers: [
        {
          name: "outputLimit",
          owner: "core",
          outcome: "answered",
        },
      ],
    });
  },
  binaryTimeout,
);

test(
  "shows where the time of each call and check went, those recorded without checks included",
  () => {
    const project = createHookedProject();

    const parts = {
      node: 40,
      metalbrain: 60,
      config: 200,
      host: 300,
      external: 3000,
    };

    const call = {
      start: "2026-01-01T00:00:00.000Z",
      event: "PostToolUse",
      check: "lintEdit",
      tool: "Edit",
      toolUse: "call",
      transcript: project.resolve("transcript.jsonl"),
      outcome: "answered",
      total: 3600,
      cpu: 500,
      idle: 3000,
      load: 0.5,
      parts,
      externals: [{ name: "sleep", duration: 3000 }],
    };

    const lint = {
      name: "lint",
      owner: "host",
      outcome: "answered",
      total: 3500,
      parts: {
        ...parts,
        node: 0,
        metalbrain: 0,
      },
    };

    const guard = {
      ...call,
      event: "PreToolUse",
      check: "guardToolUse",
      answers: [
        {
          ...lint,
          name: "shellTraps",
          owner: "core",
          outcome: "silent",
          total: 20,
        },
      ],
    };

    project.write(
      recordsFile,
      `${JSON.stringify(guard)}\n${JSON.stringify({ ...call, answers: [lint] })}\n`,
    );

    project.write(
      ".ai/stats/former/main.hooks.jsonl",
      `${JSON.stringify(call)}\n`,
    );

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

    function show(...session: readonly string[]): string {
      const shown = runExecutable(project.root, [
        "metalbrain",
        "agents",
        "hooks",
        ...session,
      ]);

      expect(shown.status, shown.output).toBe(0);

      return shown.stdout;
    }

    const shown = show("session");

    expect(shown).toMatch(
      /PostToolUse lintEdit \| Edit \| answered .* not measured .* sleep 3000 \| sleep \|/v,
    );

    expect(shown).toMatch(/PreToolUse guardToolUse .* 56400 \|/v);

    expect(shown).toContain(
      "PostToolUse lintEdit | lint | host | answered | 3500 | 0 | 200 | 300 | 3000 |",
    );

    vi.stubEnv("CLAUDE_CODE_SESSION_ID", "");

    expect(show()).toContain("PostToolUse lintEdit");

    vi.unstubAllEnvs();

    const formerly = show("former");

    expect(formerly).toContain("PostToolUse lintEdit");
    expect(formerly).not.toContain("Checks");

    const [calls = "", checks = ""] = show("--all").split("Slowest checks");

    expect(calls).toContain("| PostToolUse lintEdit | sleep | 2 |");

    expect(
      [...checks.matchAll(/lint \| host|shellTraps \| core/gv)].map(String),
    ).toEqual(["lint | host", "shellTraps | core"]);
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
