import type { WordCaps } from "#project/profile";
import type { Workspace } from "#project/workspace";
import type { GithubHost } from "#tools/github";
import type { DraftSettler, GitReader } from "#tools/planning/host/ports";
import type { PlanningOptions } from "#tools/planning/host/types/PlanningOptions.ts";
import type { Directory } from "#types";

/**
 * What planning's operations receive from the program running them.
 */
export interface PlanningHost extends GithubHost {
  /**
   * The workspace whose drafts, snapshot and instructions planning handles.
   */
  readonly workspace: Workspace;
  readonly options: PlanningOptions;
  readonly wordCaps: WordCaps;
  /**
   * The host's command generating the planning sheet.
   */
  readonly sheetCommand: string;
  /**
   * Directory of the cached copies of issues.
   */
  readonly cache: Directory;
  readonly git: GitReader;
  readonly settler: DraftSettler;
}
