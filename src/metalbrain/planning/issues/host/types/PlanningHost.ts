import type { GithubHost } from "#metalbrain/github";
import type {
  DraftSettler,
  GitReader,
} from "#metalbrain/planning/issues/host/ports";
import type { PlanningOptions } from "#metalbrain/planning/issues/host/types/PlanningOptions.ts";
import type { WordCaps } from "#metalbrain/profile";
import type { Workspace } from "#metalbrain/workspace";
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
