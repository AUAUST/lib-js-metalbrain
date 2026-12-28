import { createLoadPlans } from "#runtimes";
import { listGeneratedRules } from "#workflows/commands/operations/listGeneratedRules.ts";
import { loadInstructionInputs } from "#workflows/commands/operations/loadInstructionInputs.ts";
import { locateInstruction } from "#workflows/commands/operations/locateInstruction.ts";
import type { LoadPlan } from "#instructions";
import type { ProjectSource } from "#workflows/commands/ports";

/**
 * The load plan of each preferred runtime stating the files it loads, by
 * the runtime's name.
 */
export async function loadLoadPlans(
  source: ProjectSource,
): Promise<ReadonlyMap<string, LoadPlan>> {
  const [inputs, generated] = await Promise.all([
    loadInstructionInputs(source),
    listGeneratedRules(source),
  ]);

  return createLoadPlans({
    ...inputs,
    instructionFiles: inputs.agents.instructionFiles,
    generated,
    async locate(reference, file) {
      return locateInstruction(source, reference, file);
    },
  });
}
