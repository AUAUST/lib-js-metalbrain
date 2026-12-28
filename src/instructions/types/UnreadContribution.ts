/**
 * What a listed package contributes that metalbrain leaves out unread, which
 * stays installed as it is.
 */
export interface UnreadContribution {
  /**
   * Name of the package.
   */
  readonly package: string;
  /**
   * The paths of the texts left out, former names included; everything the
   * package installs without it.
   */
  readonly paths?: readonly string[];
  /**
   * The names of the facts left out, when `paths` are stated.
   */
  readonly facts?: readonly string[];
  /**
   * The names of the rule generators left out.
   */
  readonly generators?: readonly string[];
}
