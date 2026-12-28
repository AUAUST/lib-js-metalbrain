import {
  projectOwner,
  sharedFilesKind,
} from "#metalbrain/instructions/constants";
import { getInstructionPath } from "#metalbrain/instructions/utils/getInstructionPath.ts";
import { isUnreadReference } from "#metalbrain/instructions/utils/isUnreadReference.ts";
import { readInstructionPath } from "#metalbrain/instructions/utils/readInstructionPath.ts";
import { readPackageName } from "#metalbrain/instructions/utils/readPackageName.ts";
import type {
  InstructionRegistry,
  UnreadContribution,
} from "#metalbrain/instructions/types";

/**
 * Whether `reference` names an instruction text of a package registering none,
 * or of an entry the project no longer states, none left out `unread` aside.
 */
export function isOrphanedReference(
  reference: string,
  instructions: InstructionRegistry,
  unread: readonly UnreadContribution[] = [],
): boolean {
  const path = readInstructionPath(reference);

  if (
    reference.startsWith(".") ||
    path === undefined ||
    isUnreadReference(reference, unread)
  ) {
    return false;
  }

  const name = readPackageName(reference);

  return instructions.every((registered) => {
    if (readPackageName(registered.reference) !== name) {
      return true;
    }

    const entry = getInstructionPath(registered.entry);

    return (
      name === projectOwner &&
      path !== entry &&
      !path.startsWith(`${entry}/`) &&
      !path.startsWith(`${sharedFilesKind}/`)
    );
  });
}
