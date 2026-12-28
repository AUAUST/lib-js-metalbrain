import type { EntryShape } from "@auaust/nexus/extensions";

import type { DirectoryDescription } from "#metalbrain/instructions/ports/DirectoryDescription.ts";
import type { GeneratedRule } from "#metalbrain/instructions/ports/GeneratedRule.ts";
import type { Directory } from "#types";

/**
 * A contribution to the `agents.rules` slot: a generator of rules and
 * directory descriptions.
 */
export interface AgentRuleGenerator extends EntryShape {
  /**
   * Rule files the generator owns in the rules directory: `<name>.md` and those
   * at any depth below `<name>/`. Sync removes those it no longer returns and
   * fails on a rule outside them.
   */
  readonly name: string;
  /**
   * Lists the rules and directory descriptions to write in the project at `root`,
   * called only when an agent is preferred.
   */
  load(project: {
    /**
     * Absolute path of the project.
     */
    readonly root: Directory;
    /**
     * The directory holding its rules, relative to `root`.
     */
    readonly rulesDirectory: Directory;
  }): Promise<readonly (DirectoryDescription | GeneratedRule)[]>;
}
