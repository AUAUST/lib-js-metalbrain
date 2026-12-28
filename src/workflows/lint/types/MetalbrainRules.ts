import type { Linter } from "eslint";

export interface MetalbrainRules {
  /**
   * Write each debt marker with its statement, at the start of its own comment.
   */
  "metalbrain/debt-markers"?: Linter.RuleEntry<[]>;
}
