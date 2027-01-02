import type { InstructionMetadata } from "#instructions/ports/InstructionMetadata.ts";
import type { ReadNeed } from "#instructions/types";
import type { MetalbrainProfile } from "#project/profile";

/**
 * A rule file of the instruction registry.
 */
export interface RuleEntry extends InstructionMetadata {
  /**
   * Marks the entry as a rule, whose body sync installs under the rules directory.
   */
  readonly kind: "rule";
  /**
   * The globs the rule file applies to, written to its frontmatter; it applies
   * to every file without them.
   */
  readonly paths?:
    ((profile: MetalbrainProfile) => readonly string[]) | undefined;
  /**
   * Whether the rule applies to the project the profile describes; it always
   * applies without one.
   */
  readonly when?: ((profile: MetalbrainProfile) => boolean) | undefined;
  /**
   * Each entry whose readers read the rule, by its path among a package's texts
   * without `.md`, such as `skills/implement`, with when they read it: it counts
   * as in that entry's readings.
   */
  readonly readers?: Readonly<Record<string, ReadNeed>> | undefined;
}
