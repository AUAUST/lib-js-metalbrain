import type { InstructionDefinition } from "#metalbrain/instructions/form";
import type { InstructionEntry } from "#metalbrain/instructions/ports";
import type { Directory } from "#types";

/**
 * The instructions a project states for itself, as a package does in its
 * `./agents` export, with where their texts are.
 */
export interface ProjectInstructions {
  /**
   * Directory of the texts, each kind in its own, such as `rules`.
   */
  readonly texts: Directory;
  /**
   * Version of the instruction contract the entries are written in.
   */
  readonly version: string;
  readonly entries: readonly (InstructionDefinition | InstructionEntry)[];
}
