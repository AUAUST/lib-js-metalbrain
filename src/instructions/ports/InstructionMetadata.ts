import type { EntryShape } from "@auaust/nexus/extensions";

/**
 * What every instruction registry entry declares about its Markdown body, the
 * `<kind>s/<name>.md` text the package registering it exports.
 */
export interface InstructionMetadata extends EntryShape {
  /**
   * The body's file stem, unique within its kind across the registry.
   */
  readonly name: string;
  /**
   * The group selection prompts show the instruction under.
   */
  readonly category: string;
  /**
   * Whether init and selection prompts select the instruction by default.
   */
  readonly default?: boolean | undefined;
}
