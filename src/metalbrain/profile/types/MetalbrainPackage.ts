import type { ContributingPackage } from "#metalbrain/profile/types/ContributingPackage.ts";
import type { PackageName } from "#types";

/**
 * The package shipping metalbrain's own instructions, as its host names it.
 */
export interface MetalbrainPackage extends ContributingPackage {
  readonly name: PackageName;
}
