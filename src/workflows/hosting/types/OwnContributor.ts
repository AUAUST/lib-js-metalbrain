import type { Contributor } from "#instructions";

/**
 * A contributor metalbrain registers itself, for a host to register in turn, so
 * that a project's choices can name it.
 */
export interface OwnContributor {
  readonly name: string;
  /**
   * The package holding it: metalbrain.
   */
  readonly package: NonNullable<Contributor["package"]>;
  /**
   * Its entries by slot, in a slot the host does not open included, which
   * it leaves out.
   */
  readonly contributes: NonNullable<Contributor["contributes"]>;
}
