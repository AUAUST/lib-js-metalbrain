import { test } from "vitest";

import { program } from "@auaust/extendo";
import { checkProgram } from "@auaust/extendo/testing";

import { binaryTimeout } from "#tests/helpers/binaryTimeout.ts";
import { bindMetalbrain } from "#tests/helpers/bindMetalbrain.ts";

test(
  "declares every command soundly",
  async () => {
    await checkProgram(program({ root: bindMetalbrain() }));
  },
  binaryTimeout,
);
