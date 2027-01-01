import {
  isInstructionDefinition,
  type DocumentDefinition,
  type InstructionContribution,
  type InstructionDefinition,
  type InstructionEntry,
} from "#instructions";

/**
 * What the `agents.instructions` slot takes of `instructions`, those written
 * with markers in their former form, and of `documents`.
 */
export function listInstructionEntries(
  instructions: readonly (InstructionDefinition | InstructionEntry)[],
  documents: readonly DocumentDefinition[] = [],
): readonly InstructionContribution[] {
  return [
    ...instructions.map((entry) => {
      return isInstructionDefinition(entry)
        ? entry
        : {
            kind: entry.kind,
            name: entry.name,
            former: entry,
          };
    }),
    ...documents,
  ];
}
