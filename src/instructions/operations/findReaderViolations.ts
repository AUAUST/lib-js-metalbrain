import { keys } from "@auaust/toolkit/object";

import { getInstructionPath } from "#instructions/utils/getInstructionPath.ts";
import type {
  InstructionRegistry,
  RegisteredInstruction,
} from "#instructions/types";
import type { File } from "#types";

/**
 * Finds each reader a rule the project holds names though no entry with readings
 * of its own registers it.
 */
export async function findReaderViolations({
  instructions,
  isOwned,
}: {
  instructions: InstructionRegistry;
  /**
   * Whether the project holds a source file itself.
   */
  isOwned(source: File): Promise<boolean>;
}): Promise<readonly string[]> {
  const reading = new Set(
    instructions
      .filter(({ entry }) => {
        return (
          entry.kind !== "guide" &&
          (entry.kind !== "agent" || entry.body === undefined)
        );
      })
      .map(({ entry }) => getInstructionPath(entry)),
  );

  async function check({
    entry,
    source,
    reference,
    active,
  }: RegisteredInstruction): Promise<readonly string[]> {
    if (!active || entry.kind !== "rule" || !(await isOwned(source))) {
      return [];
    }

    return keys(entry.readers ?? {})
      .filter((path) => !reading.has(path))
      .map((path) => {
        return `${reference}: ${path}: a reader named by its entry's readers, which no entry with readings of its own registers`;
      });
  }

  const violations = await Promise.all(instructions.map(check));

  return violations.flat();
}
