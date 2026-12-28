import { readInstructionPath } from "#instructions/utils/readInstructionPath.ts";
import { readPackageName } from "#instructions/utils/readPackageName.ts";
import type { UnreadContribution } from "#instructions/types";

/**
 * Whether `reference` names a text of an instruction left out unread, one of its
 * supporting files included.
 */
export function isUnreadReference(
  reference: string,
  unread: readonly UnreadContribution[],
): boolean {
  if (reference.startsWith(".")) {
    return false;
  }

  const name = readPackageName(reference);
  const path = readInstructionPath(reference);

  return unread.some(({ package: owner, paths }) => {
    return (
      owner === name &&
      (paths === undefined ||
        paths.some((left) => {
          return path === left || path?.startsWith(`${left}/`) === true;
        }))
    );
  });
}
