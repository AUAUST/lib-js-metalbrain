import type { InstructionText } from "#metalbrain/instructions/types/InstructionText.ts";
import type { File } from "#types";

/**
 * A text installed for the instruction reading it.
 */
export interface SupportingText {
  /**
   * Name of the installed file.
   */
  readonly name: string;
  readonly source: File;
  /**
   * Reference its installed block names.
   */
  readonly reference: string;
  readonly text: InstructionText;
}
