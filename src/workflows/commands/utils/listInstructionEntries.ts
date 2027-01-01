import type {
  DocumentDefinition,
  InstructionContribution,
  InstructionEntry,
} from "#instructions";

/**
 * What the `agents.instructions` slot takes of `instructions` whose texts are
 * written with markers, and of `documents`.
 */
export function listInstructionEntries(
  instructions: readonly InstructionEntry[],
  documents: readonly DocumentDefinition[] = [],
): readonly InstructionContribution[] {
  return [
    ...instructions.map((entry) => {
      return {
        kind: entry.kind,
        name: entry.name,
        former: entry,
      };
    }),
    ...documents,
  ];
}
