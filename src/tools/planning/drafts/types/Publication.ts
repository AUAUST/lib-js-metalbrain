import type { GithubClient } from "#tools/github";
import type { IssueLocation } from "#tools/planning/contract";
import type { IssueLookup } from "#tools/planning/drafts/apis";
import type { DraftsContext } from "#tools/planning/drafts/types/DraftsContext.ts";
import type { PublishedDraft } from "#tools/planning/drafts/types/PublishedDraft.ts";
import type { PlanningHost } from "#tools/planning/host";

export interface Publication {
  readonly host: PlanningHost;
  readonly context: DraftsContext;
  readonly client: GithubClient;
  readonly lookup: IssueLookup;
  readonly drafts: readonly PublishedDraft[];
  readonly numbers: Map<string, IssueLocation>;
}
