import { isUnreadReference } from "#metalbrain/instructions/utils/isUnreadReference.ts";
import { readInstructionPath } from "#metalbrain/instructions/utils/readInstructionPath.ts";
import { readPackageName } from "#metalbrain/instructions/utils/readPackageName.ts";
import type {
  InstructionRegistry,
  UnreadContribution,
} from "#metalbrain/instructions/types";

/**
 * Whether `reference` names an instruction text of a package registering no
 * instruction, as once the host no longer lists it, none left out `unread` aside.
 */
export function isOrphanedReference(
  reference: string,
  instructions: InstructionRegistry,
  unread: readonly UnreadContribution[] = [],
): boolean {
  if (
    reference.startsWith(".") ||
    readInstructionPath(reference) === undefined ||
    isUnreadReference(reference, unread)
  ) {
    return false;
  }

  const name = readPackageName(reference);

  return instructions.every((registered) => {
    return readPackageName(registered.reference) !== name;
  });
}
