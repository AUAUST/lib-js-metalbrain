import type { CachedComment } from "#tools/planning/reads/types/CachedComment.ts";
import type { CachedIssue } from "#tools/planning/reads/types/CachedIssue.ts";

export interface IssueCopy {
  readonly issue: CachedIssue;
  readonly body: string;
  readonly comments: readonly CachedComment[];
}
