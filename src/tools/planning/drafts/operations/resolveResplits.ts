import { assemble } from "@auaust/toolkit/array";

import { parseWorkReference, toDraftReference } from "#foundation/references";
import { textReferenceSource } from "#foundation/references/constants";
import { readPlanningLog, type IssueLocation } from "#tools/planning/contract";
import { resplitLog } from "#tools/planning/contract/constants";
import { holdsResplit } from "#tools/planning/drafts/utils/holdsResplit.ts";
import { isClaimedStem } from "#tools/planning/drafts/utils/isClaimedStem.ts";
import { listDraftReferences } from "#tools/planning/drafts/utils/listDraftReferences.ts";
import { renderResplit } from "#tools/planning/drafts/utils/renderResplit.ts";
import { resolveIssueLocation } from "#tools/planning/drafts/utils/resolveIssueLocation.ts";
import { resolveReferenceStem } from "#tools/planning/drafts/utils/resolveReferenceStem.ts";
import { toLocalStem } from "#tools/planning/drafts/utils/toLocalStem.ts";
import { refreshIssue } from "#tools/planning/reads";
import type {
  Publication,
  PublishedDraft,
  Resplit,
} from "#tools/planning/drafts/types";

function createChangeFinder({ drafts, context }: Publication) {
  function normalize(reference: string) {
    return toDraftReference(resolveReferenceStem(reference, context));
  }

  function toReference(location: IssueLocation) {
    return toDraftReference(toLocalStem(location, context));
  }

  const listings = drafts
    .filter(({ manifest }) => manifest.subIssues !== undefined)
    .map((draft) => {
      return {
        reference: toDraftReference(draft.stem),
        children: listDraftReferences(draft.manifest.subIssues).map(normalize),
      };
    });

  function findParent(reference: string, remote: string) {
    const listing = listings.find(({ children }) => {
      return children.includes(reference);
    });

    if (listing !== undefined) {
      return listing.reference;
    }

    return listings.some((owner) => owner.reference === remote)
      ? undefined
      : remote;
  }

  function listChanges({ stem, remote, manifest }: PublishedDraft) {
    if (remote === undefined) {
      return [];
    }

    const attached = remote.subIssues.map(toReference);

    const listed = manifest.subIssues === undefined
      ? attached
      : listDraftReferences(manifest.subIssues).map(normalize);

    const dropped = attached.some((child) => !listed.includes(child));

    const parent = remote.parent === undefined
      ? undefined
      : toReference(remote.parent);

    const moved = (
      parent !== undefined &&
      findParent(toDraftReference(stem), parent) !== parent
    );

    return assemble(
      dropped && ["removes a published child from its `subIssues`"],
      moved && ["moves the published issue to another parent"],
    );
  }

  return { listChanges };
}

async function findPlan(
  { drafts, context, lookup, numbers }: Publication,
  draft: PublishedDraft,
): Promise<string | undefined> {
  if (draft.meaning === "plan") {
    return toDraftReference(draft.stem);
  }

  const [top] = draft.ancestors;

  if (top === undefined) {
    return;
  }

  const local = drafts.find(({ stem }) => toDraftReference(stem) === top);

  if (local !== undefined) {
    return local.meaning === "plan" ? top : undefined;
  }

  const {
    type,
  } = await lookup.find(resolveIssueLocation(top, context, numbers));

  return type === context.contractNames.types.plan ? top : undefined;
}

/**
 * Whether the Plan holding `draft` already logs its re-split for `reason`, as a
 * publish failing after it changed the links leaves it.
 */
async function isLogged(
  publication: Publication,
  draft: PublishedDraft,
  reason: string,
): Promise<boolean> {
  const { context, client, numbers } = publication;

  const unpublished = Array.from(
    reason.matchAll(new RegExp(textReferenceSource, "g")),
    ([match]) => parseWorkReference(match),
  ).some((reference) => reference?.kind !== "issue");

  if (draft.remote === undefined || unpublished) {
    return false;
  }

  const plan = await findPlan(publication, draft);

  if (
    plan === undefined ||
    !isClaimedStem(resolveReferenceStem(plan, context))
  ) {
    return false;
  }

  const { repository, number } = resolveIssueLocation(plan, context, numbers);

  const copy = await refreshIssue({ repository, client }, number, undefined);

  const lines = (copy?.comments ?? [])
    .map(({ body }) => readPlanningLog(body))
    .filter((log) => log?.name === resplitLog)
    .flatMap((log) => {
      return log?.lines ?? [];
    });

  return holdsResplit(
    lines,
    renderResplit({ draft, reason }, repository, context, numbers),
  );
}

export async function resolveResplits(publication: Publication): Promise<{
  readonly resplits: readonly Resplit[];
  readonly lines: readonly string[];
}> {
  const { listChanges } = createChangeFinder(publication);

  const resplits: Resplit[] = [];
  const lines: string[] = [];

  for (const draft of publication.drafts) {
    const changes = listChanges(draft);

    const reason = draft.manifest.resplit;

    const plan = changes.length === 0
      ? undefined
      : await findPlan(publication, draft);

    if (plan !== undefined && reason !== undefined) {
      resplits.push({
        draft,
        plan,
        reason,
      });
    } else if (plan !== undefined) {
      lines.push(
        `${draft.stem}: ${changes.join(" and ")} without a reason: set \`resplit:\` to why, which publish logs in the Plan's \`${resplitLog}\` comment`,
      );
    } else if (reason !== undefined && changes.length === 0) {
      lines.push(
        (await isLogged(publication, draft, reason))
          ? `${draft.stem}: sets \`resplit\` but its re-split is done and this reason already logged in the Plan's \`${resplitLog}\` comment: remove it`
          : `${draft.stem}: sets \`resplit\` but neither removes a published child from its \`subIssues\` nor moves the published issue to another parent: remove it`,
      );
    } else if (reason !== undefined) {
      lines.push(
        `${draft.stem}: sets \`resplit\` but no Plan holds the issue to log the re-split: remove it`,
      );
    }
  }

  return { resplits, lines };
}
