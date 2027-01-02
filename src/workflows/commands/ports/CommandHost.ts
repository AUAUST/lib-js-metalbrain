import type { WordCaps } from "#project/profile";
import type { RecordKind } from "#tools/records/store";
import type { Directory } from "#types";
import type { CommandProject } from "#workflows/commands/ports/CommandProject.ts";

/**
 * What metalbrain's commands ask their host once they run, each answer loading
 * its code only when asked.
 */
export interface CommandHost {
  /**
   * The project the run is in, loaded once per run, or the one holding
   * `directory`.
   *
   * @throws When its options are invalid.
   */
  loadProject(directory?: Directory): Promise<CommandProject>;
  /**
   * The word caps help states: those of the project the run is in, read
   * without validating its other options, or the defaults without a project
   * or valid word caps.
   */
  loadHelpWordCaps(): Promise<WordCaps>;
  /**
   * Metalbrain's own record kinds and those the project the run is in declares,
   * read without validating its other options.
   *
   * @throws When there is no project, or a declaration is refused.
   */
  loadRecordKinds(): Promise<readonly RecordKind[]>;
  /**
   * The kinds help states: those `loadRecordKinds` answers, or metalbrain's own
   * alone without a project or valid declarations.
   */
  loadHelpKinds(): Promise<readonly RecordKind[]>;
  /**
   * The log kind named `name` for its commands' help, the project's config read
   * only for a log metalbrain does not hold itself.
   *
   * @throws When no log holds `name`.
   */
  findLogKind(name: string): Promise<RecordKind>;
}
