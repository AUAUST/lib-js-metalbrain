import type {
  DocumentDefinition,
  FactDefinition,
} from "#metalbrain/instructions/form";
import type { InstructionContribution } from "#metalbrain/instructions/types";

/**
 * Whether a contribution is an instruction, rather than a document or a fact
 * instructions name.
 */
export function isInstruction(
  entry: InstructionContribution,
): entry is Exclude<
  InstructionContribution,
  DocumentDefinition | FactDefinition
> {
  return entry.kind !== "document" && entry.kind !== "fact";
}
