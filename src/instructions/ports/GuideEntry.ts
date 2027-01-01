import type { InstructionMetadata } from "#instructions/ports/InstructionMetadata.ts";

/**
 * A guide of the instruction registry: advice on a common operation, holding no
 * strict instruction, as nothing ensures that it is read.
 */
export interface GuideEntry extends Omit<
  InstructionMetadata,
  "category" | "default"
> {
  /**
   * Marks the entry as a guide, which nothing installs: a command lists it with
   * its title and description, the line saying when it helps, and prints it.
   */
  readonly kind: "guide";
}
