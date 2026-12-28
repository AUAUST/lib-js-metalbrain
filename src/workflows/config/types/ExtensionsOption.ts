import type { PackageName } from "#types";
import type { PackageChoices } from "#workflows/config/types/PackageChoices.ts";

/**
 * What `extensions` holds: the names of installed packages stating their
 * instructions, what to take of each, or a list of both.
 */
export type ExtensionsOption =
  | PackageChoices
  | readonly (PackageName | PackageChoices)[];
