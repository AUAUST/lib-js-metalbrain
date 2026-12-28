import { expect, test } from "vitest";

import { binaryTimeout } from "#tests/helpers/binaryTimeout.ts";
import { createHookedProject } from "#tests/helpers/createHookedProject.ts";
import { hookCalls } from "#tests/helpers/hookCalls.ts";

const { guard, limit, runs, prints } = hookCalls;

const configReader = /\/node_modules\/(?:c12|@auaust\/nexus)\//v;

test.each([
  ["a command holding no guarded word", guard, runs("ls"), []],
  [
    "a subagent's command holding no guarded word",
    guard,
    {
      ...runs("ls"),
      agent_id: "agent",
      agent_type: "worker",
    },
    ["git"],
  ],
  ["an output within the limit", limit, prints("short"), []],
])(
  "%s loads neither the config nor the host",
  (_case, args, payload, commands) => {
    const run = createHookedProject().trace(args, payload);

    expect(run.status, run.stderr).toBe(0);
    expect(run.modules).not.toHaveLength(0);

    expect(
      run.modules.filter((url) => {
        return url.includes("/.config/") || configReader.test(url);
      }),
    ).toEqual([]);

    expect(run.commands).toEqual(commands);
  },
  binaryTimeout,
);

test(
  "an output past the limit loads no project",
  () => {
    const run = createHookedProject().trace(limit, prints("x".repeat(20)));

    expect(run.stdout).toContain("past the 10 output limit");
    expect(run.modules.filter((url) => url.includes("/.config/"))).toEqual([]);
  },
  binaryTimeout,
);

test.each([
  [
    "a host's trap word",
    guard,
    runs("pnpm skiff sail"),
    "skiff needs a harbour",
  ],
  ["a trap word of its own", guard, runs("npx tsc"), "pnpm exec <bin>"],
  [
    "a host's trap word, its hook command written before it held any",
    guard.slice(0, 2),
    runs("pnpm skiff sail"),
    "skiff needs a harbour",
  ],
])(
  "answers %s",
  (_case, args, payload, answer) => {
    const { stdout } = createHookedProject().trace(args, payload);

    expect(stdout).toContain(answer);
  },
  binaryTimeout,
);
