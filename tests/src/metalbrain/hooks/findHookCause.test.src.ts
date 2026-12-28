import { expect, test } from "vitest";

import {
  attributeHookTime,
  findHookCause,
  omitHostTime,
  sumHookTimes,
} from "#metalbrain/hooks";

test("counts each moment once, for the innermost part", () => {
  expect(
    attributeHookTime(
      [
        {
          part: "node",
          start: 0,
          end: 30,
        },
        {
          part: "config",
          start: 50,
          end: 200,
        },
        {
          part: "host",
          start: 100,
          end: 300,
          usage: {
            start: { cpu: 0, idle: 0 },
            end: { cpu: 0, idle: 0 },
          },
        },
        {
          part: "external",
          name: "git",
          start: 120,
          end: 160,
        },
        {
          part: "external",
          name: "gh",
          start: 140,
          end: 180,
        },
      ],
      400,
    ),
  ).toStrictEqual({
    node: 30,
    metalbrain: 120,
    config: 50,
    host: 140,
    external: 60,
  });
});

test.each([
  [2, 100, "a busy machine"],
  [2, 1500, "loading the project's config"],
  [0.5, 100, "loading the project's config"],
])("under a load of %d, idle %d ms, names %s", (load, idle, name) => {
  expect(
    findHookCause({
      total: 2000,
      cpu: 300,
      idle,
      load,
      parts: {
        node: 100,
        metalbrain: 300,
        config: 1600,
        host: 0,
        external: 0,
      },
      externals: [],
    }).name,
  ).toBe(name);
});

const node = {
  part: "node",
  start: 0,
  end: 100,
} as const;

test.each([
  [
    "an idle host",
    { cpu: 0, idle: 3000 },
    { cpu: 300, idle: 3000 },
    "a busy machine",
    1200,
  ],
  [
    "a stalled host",
    { cpu: 0, idle: 0 },
    { cpu: 1400, idle: 0 },
    "metalbrain itself",
    1400,
  ],
])(
  "judges a call by its time without %s",
  (_, hosted, used, name, duration) => {
    const none = { cpu: 0, idle: 0 };

    const trace = {
      total: 4500,
      ...used,
      load: 2,
      spans: [
        node,
        {
          part: "host",
          start: 200,
          end: 2200,
          usage: { start: none, end: none },
        },
        {
          part: "host",
          start: 1200,
          end: 3200,
          usage: { start: none, end: hosted },
        },
        {
          part: "external",
          name: "eslint",
          start: 300,
          end: 3100,
        },
      ],
    } as const;

    const counted = sumHookTimes(omitHostTime(trace));

    expect(counted).toMatchObject({
      total: 1500,
      parts: {
        node: 100,
        metalbrain: 1400,
        host: 0,
        external: 0,
      },
      externals: [],
    });

    expect(findHookCause(counted)).toStrictEqual({ name, duration });
  },
);

test("keeps a command metalbrain waits for beside a host's check", () => {
  const usage = {
    start: { cpu: 0, idle: 0 },
    end: { cpu: 0, idle: 500 },
  };

  const counted = sumHookTimes(
    omitHostTime({
      total: 2000,
      cpu: 100,
      idle: 1700,
      load: 0,
      spans: [
        node,
        {
          part: "external",
          name: "git status",
          start: 200,
          end: 1800,
        },
        {
          part: "host",
          start: 1000,
          end: 1500,
          usage,
        },
      ],
    }),
  );

  expect(counted).toMatchObject({
    total: 1500,
    idle: 1200,
    externals: [{ name: "git status", duration: 1100 }],
  });
});
