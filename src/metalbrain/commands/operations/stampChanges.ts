import { stampUncommittedFiles } from "#metalbrain/git";
import type { Directory, File } from "#types";

/**
 * What tells one state of each uncommitted file of `checkout` from another,
 * by its path in it.
 *
 * @throws {Error} When git fails.
 */
export function stampChanges(
  checkout: Directory,
): Promise<Readonly<Record<File, string>>> {
  return stampUncommittedFiles(checkout);
}
