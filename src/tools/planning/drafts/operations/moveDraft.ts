import { assemble } from "@auaust/toolkit/array";
import { defined } from "@auaust/toolkit/object";

import { claimAround } from "#tools/planning/drafts/operations/claimAround.ts";
import { findParentStem } from "#tools/planning/drafts/operations/findParentStem.ts";
import { openDraft } from "#tools/planning/drafts/operations/openDraft.ts";
import { saveDraft } from "#tools/planning/drafts/operations/saveDraft.ts";
import { findDraftContract } from "#tools/planning/drafts/utils/findDraftContract.ts";
import { insertSubIssue } from "#tools/planning/drafts/utils/insertSubIssue.ts";
import { readyMovedDraft } from "#tools/planning/drafts/utils/readyMovedDraft.ts";
import { removeSubIssue } from "#tools/planning/drafts/utils/removeSubIssue.ts";
import { resolveReferenceStem } from "#tools/planning/drafts/utils/resolveReferenceStem.ts";
import { locateDraft } from "#tools/planning/reads";
import type { DraftChanges, DraftsContext } from "#tools/planning/drafts/types";
import type { PlanningHost } from "#tools/planning/host";

/**
 * Takes the issue at `stem` out of the draft of `current` and lists it in that
 * of `target`, as the same draft when both are one.
 *
 * @returns The drafts changed, and whether `target` lacks the issue's gist.
 */
async function relist(
  host: PlanningHost,
  stem: string,
  { current, target }: { current?: string; target?: string },
  { after, why }: DraftChanges,
  context: DraftsContext,
) {
  const old = current === undefined
    ? undefined
    : await openDraft(host, current, context);

  const entry = old && removeSubIssue(old.manifest, stem, context);

  if (why !== undefined && current !== target) {
    old?.manifest.set("resplit", why);
  }

  if (target === undefined) {
    return { changed: assemble(old !== undefined && [old]), fills: false };
  }

  const next = old !== undefined && target === current
    ? old
    : await openDraft(host, target, context);

  insertSubIssue(next, stem, { after, entry }, context);

  return {
    changed: [...new Set(assemble(old !== undefined && [old], [next]))],
    fills: (
      entry === undefined &&
      findDraftContract(next.manifest, context.contractNames)?.subIssues ===
        "roadmap"
    ),
  };
}

/**
 * Lists the issue at `stem` under another parent, or none, in the parents'
 * drafts, readying every draft the publish of a published issue then needs.
 *
 * @returns What it did, and what is left to write before publishing.
 */
export async function moveDraft(
  host: PlanningHost,
  stem: string,
  changes: DraftChanges,
  context: DraftsContext,
) {
  const { parent, why } = changes;

  const target = parent === undefined || parent === "none"
    ? undefined
    : resolveReferenceStem(parent, context);

  if (target === stem) {
    throw new Error(`${stem} cannot be its own parent`);
  }

  const current = await findParentStem(host, stem, context);

  if (target === undefined && current === undefined) {
    throw new Error(`${stem} has no parent`);
  }

  const {
    changed,
    fills,
  } = await relist(host, stem, defined({ current, target }), changes, context);

  const around = current === target
    ? []
    : await claimAround(host, stem, target, changed, context);

  for (const draft of changed) {
    await saveDraft(host, draft);
  }

  const moved = around.find((draft) => draft.stem === stem);

  const left = moved === undefined
    ? []
    : readyMovedDraft(
        moved,
        {
          target,
          current,
          why,
        },
        context,
      );

  if (moved !== undefined) {
    await saveDraft(host, moved);
  }

  const together = new Set([...changed, ...around].map((draft) => draft.stem));

  return assemble(
    [...changed, ...around].flatMap(({ lines }) => lines),
    [
      target === undefined
        ? `${stem}: taken out of ${current ?? ""}`
        : `${stem}: listed in ${target}`,
    ],
    fills &&
      target !== undefined && [
        `${target}: write the gist of ${stem} in ${locateDraft(target)}`,
      ],
    left,
    together.size > 1 && [`Publish ${[...together].join(",")} together`],
  );
}
