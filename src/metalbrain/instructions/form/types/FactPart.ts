import type { ListJoin } from "#metalbrain/instructions/form/types/ListJoin.ts";

/**
 * A value resolved where the instruction installs. A region of its slot's name
 * is kept when the fact is stated, an inverted one when it is not.
 */
export interface FactPart {
  readonly kind: "fact";
  /**
   * Package declaring the fact.
   */
  readonly package: string;
  readonly name: string;
  readonly args?: readonly string[] | undefined;
  /**
   * How a list reads in the text, which a fact holding one must state.
   */
  readonly join?: ListJoin | undefined;
}
