import type { InstructionEntry } from "#metalbrain/instructions/ports";

/**
 * An entry written in the former form, its body a text holding markers, carried
 * unchanged under the kind and name its slot tells it by.
 */
export interface FormerInstruction {
  readonly kind: InstructionEntry["kind"];
  readonly name: string;
  readonly former: InstructionEntry;
}
