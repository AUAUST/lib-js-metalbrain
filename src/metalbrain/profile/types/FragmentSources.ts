import type { MetalbrainPackage } from "#metalbrain/profile/types/MetalbrainPackage.ts";

/**
 * Where instruction fragments come from: the active extensions' names and the
 * roots of the packages shipping only their own, metalbrain's first.
 */
export interface FragmentSources {
  readonly metalbrain: MetalbrainPackage;
  readonly extensions: ReadonlySet<string>;
  /**
   * Whether each extension a contributing package declares is active, by the
   * names of the package and the extension.
   */
  readonly declared: ReadonlyMap<string, ReadonlyMap<string, boolean>>;
  readonly origins: readonly URL[];
  /**
   * The package roots which may ship texts nothing registers.
   */
  readonly unchecked: ReadonlySet<URL["href"]>;
}
