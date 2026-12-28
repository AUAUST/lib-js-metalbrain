import { existsSync, readFileSync } from "node:fs";

import { describe, expect, test } from "vitest";

import { binaryTimeout } from "#tests/helpers/binaryTimeout.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { runExecutable } from "#tests/helpers/runExecutable.ts";
import { runGit } from "#tests/helpers/runGit.ts";

const cause = "harbour is closed";

const transcript = `${JSON.stringify({
  type: "user",
  message: { role: "user", content: "Issue: #12" },
})}\n`;

function createProject() {
  const project = createTemporaryProject({
    "package.json": '{"type":"module"}',
    ".config/metalbrain.mjs": `throw new Error("${cause}");\n`,
    "transcript.jsonl": transcript,
  });

  runGit(project.root, "init", "--quiet");

  return project;
}

function runHook(
  { root }: { readonly root: string },
  args: readonly string[],
  payload: object = {},
) {
  const {
    status,
    stdout,
    stderr,
  } = runExecutable(root, ["metalbrain", "hook", "claude", ...args], {
    session_id: "session",
    agent_id: "agent",
    agent_type: "worker",
    transcript_path: `${root}/transcript.jsonl`,
    agent_transcript_path: `${root}/transcript.jsonl`,
    cwd: root,
    ...payload,
  });

  expect(status, stderr).toBe(0);

  return stdout.trim();
}

function expectOneMessage(stdout: string) {
  const { systemMessage, ...output } = JSON.parse(stdout) as {
    systemMessage: string;
  };

  expect(systemMessage.split(cause)).toHaveLength(2);
  expect(systemMessage).toContain("pnpm install");
  expect(JSON.stringify(output)).not.toContain('"deny"');
  expect(output).not.toHaveProperty("decision");
}

function bash(command: string) {
  return {
    tool_name: "Bash",
    tool_use_id: "call",
    tool_input: { command },
  };
}

describe("a configuration failing to load", { timeout: binaryTimeout }, () => {
  test.each([
    ["a shell command", ["PreToolUse", "guardToolUse"], bash("ls")],
    [
      "an issue command",
      ["PreToolUse", "guardToolUse"],
      bash("git status; gh issue list"),
    ],
    [
      "a dispatch",
      ["PreToolUse", "guardToolUse"],
      {
        tool_name: "Agent",
        tool_input: { subagent_type: "worker", prompt: "Issue: o/r#1" },
      },
    ],
    [
      "a resumed agent",
      ["PreToolUse", "guardToolUse"],
      {
        tool_name: "SendMessage",
        tool_input: { to: "agent" },
      },
    ],
    [
      "a shell output",
      ["PostToolUse", "limitOutput"],
      {
        tool_name: "Bash",
        tool_response: { stdout: "Short" },
      },
    ],
    [
      "an edit",
      ["PostToolUse", "lintEdit"],
      {
        tool_name: "Edit",
        tool_input: { file_path: "a.ts" },
      },
    ],
    ["a gated stop", ["Stop", "gateStop"], {}],
  ])("lets %s go on with one message", (_case, args, payload) => {
    expectOneMessage(runHook(createProject(), args, payload));
  });

  test("keeps refusing metalbrain's own shell traps, naming the failure once", () => {
    const { hookSpecificOutput: output } = JSON.parse(
      runHook(
        createProject(),
        ["PreToolUse", "guardToolUse"],
        bash("git status; npm install"),
      ),
    ) as {
      hookSpecificOutput: {
        permissionDecision: string;
        permissionDecisionReason: string;
      };
    };

    expect(output.permissionDecision).toBe("deny");
    expect(output.permissionDecisionReason).toContain("pnpm <script>");
    expect(output.permissionDecisionReason.split(cause)).toHaveLength(2);
  });

  test("keeps refusing a git command it cannot read", () => {
    const { hookSpecificOutput: output } = JSON.parse(
      runHook(
        createProject(),
        ["PreToolUse", "guardToolUse"],
        bash("git status ${=d}"),
      ),
    ) as { hookSpecificOutput: { permissionDecision: string } };

    expect(output.permissionDecision).toBe("deny");
  });

  test("keeps recording the files an agent's shell call changes", () => {
    const project = createProject();

    runHook(project, ["PreToolUse", "guardToolUse"], bash("touch new.txt"));

    const calls = runGit(project.root, "ls-files", "--others", ".ai/stats");

    expect(calls).toContain("call");
  });

  test("records a run without its issue, with one message", () => {
    const project = createProject();

    expect(runHook(project, ["SubagentStart"])).toBe("");

    expectOneMessage(runHook(project, ["SubagentStop"]));

    const record = project.resolve(".ai/stats/session/agent.json");

    expect(existsSync(record)).toBe(true);
    expect(readFileSync(record, "utf-8")).toContain("worker");
  });

  test("says nothing on events needing no project", () => {
    const project = createProject();

    expect(runHook(project, ["PreToolUse"], bash("ls"))).toBe("");

    expect(
      runHook(project, ["PostToolUse"], {
        ...bash("ls"),
        tool_response: { stdout: "" },
      }),
    ).toBe("");

    expect(
      runHook(
        project,
        [
          "PostToolUse",
          "lintEdit",
          "--when",
          JSON.stringify({
            edit: {
              lint: { endings: [".ts"] },
            },
          }),
        ],
        {
          tool_name: "Edit",
          tool_input: { file_path: "notes.txt" },
        },
      ),
    ).toBe("");
  });
});
