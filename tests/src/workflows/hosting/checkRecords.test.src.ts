import { expect, test, vi } from "vitest";

import { openHostedProject } from "#tests/helpers/openHostedProject.ts";
import { checkProject, checkRecords } from "#workflows/hosting";

vi.mock("#workflows/commands/operations/loadInstructionInputs.ts", () => {
  return {
    loadInstructionInputs() {
      throw new Error("The instructions cannot load");
    },
  };
});

test("the records are checked without loading the instructions", async () => {
  const { project } = await openHostedProject({ preferred: ["claude"] });

  expect(await checkRecords(project)).toEqual([]);

  const failed = (await checkProject(project)).map(({ check }) => check);

  expect(failed).toContain("table-cells");
  expect(failed).not.toContain("records");
});
