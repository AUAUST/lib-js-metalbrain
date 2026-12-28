import { expect, test } from "vitest";

import { toFailOpenOutput } from "#harnesses/claude/hooks";

test("shows the fields of a thrown plain object", () => {
  expect(
    toFailOpenOutput(["metalbrain", "hook"], { code: "ENOENT" }).systemMessage,
  ).toContain(
    "metalbrain hook: the checks needing what failed are off: { code: 'ENOENT' }\n",
  );
});
