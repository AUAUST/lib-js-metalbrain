import type { InstructionDocument } from "#metalbrain/instructions/form/types/InstructionDocument.ts";
import type { ReadNeed } from "#metalbrain/instructions/types";

/**
 * A document an instruction's readers read: the package holding it, its path
 * among that package's texts without `.md`, when they read it and what it is.
 */
export interface DocumentReading {
  readonly package: string;
  readonly text: string;
  readonly need: ReadNeed;
  readonly document: InstructionDocument;
}
