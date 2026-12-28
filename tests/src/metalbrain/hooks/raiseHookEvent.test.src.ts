import { expect, test, vi } from "vitest";

import {
  hasAnswer,
  raiseHookEvent,
  type AnyHookAnswer,
  type HookVerdict,
} from "#metalbrain/hooks";

const run = {
  runtime: "claude",
  session: "s1",
  agent: "main",
};

const moment = {
  directory: "/project",
  root: "/project",
  run,
  command: "git push",
};

function answer(
  name: string,
  respond: () => HookVerdict | undefined,
  when?: { readonly words?: readonly string[]; readonly pattern?: string },
) {
  return {
    event: "command",
    name,
    owner: "tool",
    ...(when === undefined ? {} : { when }),
    load: vi.fn(() => Promise.resolve(respond)),
  } satisfies AnyHookAnswer;
}

const deny = { decision: "deny", reason: "no" } as const;

test("loads only the answers whose condition the moment meets", async () => {
  const word = answer("word", () => {}, { words: ["git"] });

  const pattern = answer("pattern", () => {}, { pattern: "pu.h" });

  const other = answer("other", () => deny, { words: ["gi", "push/"] });

  const {
    verdict,
  } = await raiseHookEvent("command", moment, [word, pattern, other]);

  expect(verdict).toBeUndefined();

  expect(word.load).toHaveBeenCalledOnce();

  expect(pattern.load).toHaveBeenCalledOnce();

  expect(other.load).not.toHaveBeenCalled();
});

test("follows the conditions given over those stated", async () => {
  const stated = answer("stated", () => deny, { words: ["git"] });

  const conditions = {
    command: {
      stated: { words: ["npm"] },
    },
  };

  expect(hasAnswer("command", moment, conditions)).toBe(false);

  expect(hasAnswer("command", moment, undefined)).toBe(true);

  const { verdict } = await raiseHookEvent(
    "command",
    moment,
    [stated, answer("unlisted", () => deny)],
    conditions,
  );

  expect(verdict).toBeUndefined();
});

test("joins contexts, and names a failing answer without stopping the others", async () => {
  const error = new Error("broken");

  const result = await raiseHookEvent("command", moment, [
    answer("first", () => {
      return { decision: "context", context: "one" };
    }),
    answer("failing", () => {
      throw error;
    }),
    answer("last", () => {
      return {
        decision: "context",
        context: "two",
        notify: true,
      };
    }),
  ]);

  expect(result).toStrictEqual({
    verdict: {
      decision: "context",
      context: "one\ntwo",
      notify: true,
    },
    failures: [
      {
        name: "failing",
        owner: "tool",
        error,
      },
    ],
  });
});

test("ends at the first refusal, dropping the context before it", async () => {
  const after = answer("after", () => {});

  const { verdict } = await raiseHookEvent("command", moment, [
    answer("before", () => {
      return { decision: "context", context: "one" };
    }),
    answer("refusing", () => deny),
    after,
  ]);

  expect(verdict).toStrictEqual(deny);

  expect(after.load).not.toHaveBeenCalled();
});
