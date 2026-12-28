import type { CachedIssue } from "#tools/planning/reads/types/CachedIssue.ts";
import type { LocatedCopy } from "#tools/planning/reads/types/LocatedCopy.ts";
import type { File } from "#types";

export interface IssueRead extends LocatedCopy {
  readonly issue: CachedIssue;
  readonly body: string;
  readonly draft: File | undefined;
}
