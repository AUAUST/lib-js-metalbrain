import { expect, test } from "vitest";

import { binaryTimeout } from "#tests/helpers/binaryTimeout.ts";
import { createHookedProject } from "#tests/helpers/createHookedProject.ts";
import { hookCalls } from "#tests/helpers/hookCalls.ts";

const { guard, limit, runs, prints } = hookCalls;

const agent = { agent_id: "agent", agent_type: "worker" };

/**
 * What each hook may load, in modules and kilobytes, and the commands it starts.
 */
const ceilings = [
  ["guardToolUse, no word to check", guard, runs("ls"), 47, 120, []],
  [
    "guardToolUse, no word to check, in a subagent",
    guard,
    {
      ...runs("ls"),
      ...agent,
    },
    68,
    345,
    ["git"],
  ],
  ["guardToolUse, naming git", guard, runs("git status"), 112, 590, []],
  [
    "guardToolUse, naming gh and an issue",
    guard,
    runs("gh issue view 1"),
    275,
    1300,
    [],
  ],
  [
    "guardToolUse, dispatching on no issue",
    guard,
    {
      tool_name: "Agent",
      tool_input: {
        subagent_type: "x",
        prompt: "Sail\n\nThoroughness: scoped",
      },
    },
    250,
    1150,
    [],
  ],
  [
    "guardToolUse, dispatching with no thoroughness level",
    guard,
    {
      tool_name: "Agent",
      tool_input: { subagent_type: "x", prompt: "Sail" },
    },
    255,
    1150,
    [],
  ],
  [
    "guardToolUse, resuming",
    guard,
    {
      tool_name: "SendMessage",
      tool_input: { to: "agent" },
    },
    255,
    1150,
    [],
  ],
  ["limitOutput, within the limit", limit, prints("short"), 47, 120, []],
  ["limitOutput, past the limit", limit, prints("x".repeat(20)), 53, 335, []],
  [
    "lintEdit",
    ["PostToolUse", "lintEdit"],
    {
      tool_name: "Edit",
      tool_input: { file_path: "package.json" },
    },
    245,
    1150,
    [],
  ],
  [
    "lintEdit, a file the host does not lint",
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
    47,
    120,
    [],
  ],
  [
    "thoroughness",
    ["thoroughness", "--level", "scoped"],
    {
      ...runs("ls"),
      ...agent,
    },
    40,
    116,
    [],
  ],
  ["gateStop", ["Stop", "gateStop"], agent, 260, 1150, ["git"]],
] as const;

test.each(ceilings)(
  "%s holds its ceiling",
  (_case, args, payload, modules, kilobytes, commands) => {
    const project = createHookedProject();

    project.write(
      ".ai/stats/session/agent.calls.jsonl",
      `${JSON.stringify({ tool: "Write", path: project.resolve("package.json") })}\n`,
    );

    const run = project.trace(args, payload);

    expect(run.status, run.stderr).toBe(0);
    expect.soft(run.modules.length).toBeLessThanOrEqual(modules);
    expect.soft(run.bytes / 1000).toBeLessThanOrEqual(kilobytes);
    expect.soft(run.commands).toEqual(commands);
  },
  binaryTimeout,
);
