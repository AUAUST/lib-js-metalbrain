import { claimIssues } from "#tools/planning/drafts/operations/claimIssues.ts";
import { readDraft } from "#tools/planning/drafts/operations/readDraft.ts";
import { isClaimedStem } from "#tools/planning/drafts/utils/isClaimedStem.ts";
import { locateFetchedIssue } from "#tools/planning/drafts/utils/locateFetchedIssue.ts";
import { resolveReferenceStem } from "#tools/planning/drafts/utils/resolveReferenceStem.ts";
import { locateDraft } from "#tools/planning/reads";
import type { DraftsContext, OpenedDraft } from "#tools/planning/drafts/types";
import type { PlanningHost } from "#tools/planning/host";

/**
 * Opens the draft of the issue `reference` names, claiming a published
 * issue that has none.
 *
 * @throws {Error} When it names a draft that does not exist.
 */
export async function openDraft(
  host: PlanningHost,
  reference: string,
  context: DraftsContext,
): Promise<OpenedDraft> {
  const { filesystem } = host.workspace;

  const stem = resolveReferenceStem(reference, context);

  const file = locateDraft(stem);

  const claims = !(await filesystem.exists(file)) && isClaimedStem(stem);

  if (claims) {
    await claimIssues(host, [stem]);
  }

  const draft = await readDraft(filesystem, file);

  if (draft === undefined) {
    throw new Error(`${stem} has no draft at ${file}`);
  }

  const fetched = await readDraft(filesystem, locateFetchedIssue(stem));

  const lines = claims ? [`${stem}: claimed`] : [];

  if (claims && draft.manifest.get("claim") === "existing") {
    lines.push(`${stem}: another maintainer is drafting it too`);
  }

  return {
    stem,
    manifest: draft.manifest,
    body: draft.body.replaceAll("\r\n", "\n"),
    published: fetched?.body.replaceAll("\r\n", "\n"),
    lines,
  };
}
