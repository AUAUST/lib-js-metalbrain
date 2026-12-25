import { expect, test } from "vitest";

import * as library from "@auaust/metalbrain";

test("the package entry loads", () => {
  expect(library).toBeDefined();
});
