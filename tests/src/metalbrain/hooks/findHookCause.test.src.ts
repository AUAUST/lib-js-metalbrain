import { expect, test } from "vitest";

import { attributeHookTime, findHookCause } from "#metalbrain/hooks";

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
