import type {
  InstructionEntry,
  RuleEntry,
} from "#metalbrain/instructions/ports";
import type { InstructionReadings } from "#metalbrain/instructions/types/InstructionReadings.ts";
import type { InstructionText } from "#metalbrain/instructions/types/InstructionText.ts";
import type { SupportingText } from "#metalbrain/instructions/types/SupportingText.ts";
import type { File } from "#types";

/**
 * An entry whose rule globs are taken from the facts.
 */
type Settled<Entry extends InstructionEntry> = Entry extends RuleEntry
  ? Omit<Entry, "paths"> & { readonly paths?: readonly string[] }
  : Entry;

/**
 * An instruction registry entry resolved to its Markdown body.
 */
export interface RegisteredInstruction<
  Entry extends InstructionEntry = InstructionEntry,
> {
  readonly entry: Settled<Entry>;
  /**
   * File of the body.
   */
  readonly source: File;
  /**
   * Package specifier of the body, or for a definition of its entry.
   */
  readonly reference: string;
  readonly text: InstructionText;
  /**
   * The title and description of the instruction.
   *
   * @throws {Error} The body's frontmatter states anything else.
   */
  describe(): Promise<{
    readonly title: string;
    readonly description: string;
  }>;
  /**
   * The texts installed beside the skill holding the instruction's body, or else
   * in the shared folder, those its markers name aside.
   */
  listSupporting(): Promise<readonly SupportingText[]>;
  /**
   * Root of the package shipping the body.
   */
  readonly origin: URL;
  /**
   * Whether the entry applies to the project.
   */
  readonly active: boolean;
  /**
   * What the entry's readers read beyond its body: its `readings` and the rules
   * naming it in their `readers`.
   */
  readonly readings: InstructionReadings;
  /**
   * Whether a host contributed the entry, those it registers in every
   * project aside.
   */
  readonly contributed: boolean;
}
