import { findBriefLevel, thoroughnessLevels } from "#hooks";
import type { InstructionRegistry } from "#instructions";

/**
 * What a brief to `role` naming no known thoroughness level must add, or
 * `undefined` when it names one or the project defines no such agent.
 */
export async function checkBriefLevel(
  loadInstructions: () => Promise<InstructionRegistry>,
  role: string,
  brief: string,
): Promise<string | undefined> {
  if (findBriefLevel(brief) !== undefined) {
    return;
  }

  const [{ getAgentDefinitions }, instructions] = await Promise.all([
    import("#runtimes/operations/getAgentDefinitions.ts"),
    loadInstructions(),
  ]);

  const definitions = getAgentDefinitions(instructions);

  return definitions.some(({ entry }) => entry.name === role)
    ? `add a \`Thoroughness: <level>\` line to the brief, after its other \`<Name>:\` lines, naming one of: ${thoroughnessLevels.join(", ")}`
    : undefined;
}
