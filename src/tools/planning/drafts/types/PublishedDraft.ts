import type {
  ContractMeaning,
  FetchedIssue,
  IssueAccess,
  IssueContract,
} from "#tools/planning/contract";
import type { Draft } from "#tools/planning/drafts/types/Draft.ts";
import type { DraftManifest } from "#tools/planning/drafts/types/DraftManifest.ts";
import type { ManifestTarget } from "#tools/planning/drafts/types/ManifestTarget.ts";
import type { RenumberedEntry } from "#tools/planning/drafts/types/RenumberedEntry.ts";

export interface PublishedDraft {
  stem: string;
  readonly origin: string;
  body: string;
  remote: FetchedIssue | undefined;
  ancestors: readonly string[];
  renumbered: readonly RenumberedEntry[];
  readonly draft: Draft;
  manifest: DraftManifest;
  readonly target: ManifestTarget;
  readonly access: IssueAccess;
  readonly meaning: ContractMeaning | undefined;
  readonly contract: IssueContract | undefined;
}
