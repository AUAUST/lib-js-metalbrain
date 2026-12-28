import { expect, test } from "vitest";

import { recordHookCall } from "#metalbrain/claude/hooks/operations/recordHookCall.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import type { HookTrace } from "#metalbrain/hooks";

const none = { cpu: 0, idle: 0 };

const hook = {
  event: "PostToolUse",
  check: "lintEdit",
  outcome: "answered",
} as const;

const main = { session_id: "session" };

const quick: HookTrace = {
  total: 100,
  cpu: 100,
  idle: 0,
  load: 0,
  spans: [],
};

const slow: HookTrace = {
  ...quick,
  total: 3100,
  idle: 3000,
  spans: [
    {
      part: "external",
      name: "sleep",
      start: 100,
      end: 3100,
    },
  ],
};

const slowHost: HookTrace = {
  ...slow,
  spans: [
    ...slow.spans,
    {
      part: "host",
      start: 100,
      end: 3100,
      usage: {
        start: none,
        end: { cpu: 0, idle: 3000 },
      },
    },
  ],
};

const told = "3.1 s, the host's checks aside, 3.0 s of it for sleep: `pnpm metalbrain agents hooks session` shows where each call's time went.";

test("tells the user once a session of a slow hook", async () => {
  const { root } = createTemporaryProject();

  expect(await recordHookCall(root, main, hook, slow)).toBe(
    `metalbrain's lintEdit hook held the agent ${told}`,
  );

  expect(await recordHookCall(root, main, hook, slow)).toBeUndefined();
});

test("tells of a subagent's slow hook at the main session's next hook", async () => {
  const { root } = createTemporaryProject();

  const subagent = {
    ...main,
    agent_id: "a1",
    agent_type: "worker",
  };

  const { check: _check, ...asynchronous } = hook;

  expect(await recordHookCall(root, subagent, hook, slow)).toBeUndefined();

  expect(await recordHookCall(root, main, asynchronous, quick)).toBeUndefined();

  expect(await recordHookCall(root, main, hook, quick)).toBe(
    `metalbrain's lintEdit hook held the worker subagent \`a1\` ${told}`,
  );

  expect(await recordHookCall(root, main, hook, quick)).toBeUndefined();
});

test("tells nothing of a hook slow through its host's checks alone", async () => {
  const { root } = createTemporaryProject();

  expect(await recordHookCall(root, main, hook, slowHost)).toBeUndefined();
});
