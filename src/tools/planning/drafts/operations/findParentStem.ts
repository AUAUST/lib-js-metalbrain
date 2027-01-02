import { isSeq } from "yaml";

import { parseStem } from "#foundation/references";
import { createGithubClient } from "#tools/github";
import { fetchIssue } from "#tools/planning/contract";
import { readLocalDrafts } from "#tools/planning/drafts/operations/readLocalDrafts.ts";
import { findSubIssue } from "#tools/planning/drafts/utils/findSubIssue.ts";
import { toLocalStem } from "#tools/planning/drafts/utils/toLocalStem.ts";
import { resolveStem } from "#tools/planning/reads";
import type { DraftsContext } from "#tools/planning/drafts/types";
import type { PlanningHost } from "#tools/planning/host";

/**
 * The stem of the parent of the issue at `stem`: the local draft listing it,
 * otherwise the one GitHub holds unless a draft of it lists it no more.
 */
export async function findParentStem(
  host: PlanningHost,
  stem: string,
  context: DraftsContext,
) {
  const drafts = await readLocalDrafts(host.workspace.filesystem);

  for (const [parent, draft] of drafts) {
    const subIssues = draft?.manifest.get("subIssues", true);

    if (
      isSeq(subIssues) &&
      findSubIssue(subIssues.items, stem, context) !== -1
    ) {
      return parent;
    }
  }

  const parsed = parseStem(stem);

  if (parsed?.kind !== "issue") {
    return;
  }

  const { parent } = await fetchIssue(
    {
      repository: resolveStem(parsed, context).repository,
      client: await createGithubClient(),
      contractNames: context.contractNames,
    },
    parsed.number,
  );

  const held = parent && toLocalStem(parent, context);

  return held === undefined || drafts.has(held) ? undefined : held;
}
