import type { InstalledDependency } from "#foundation/data";

/**
 * An installed package stating when it helps.
 */
export interface Helper extends Omit<InstalledDependency, "manifest"> {
  /**
   * The version installed; `undefined` when it states no valid one.
   */
  readonly version: string | undefined;
  /**
   * When it helps, by its own claim.
   */
  readonly helps: string;
}
