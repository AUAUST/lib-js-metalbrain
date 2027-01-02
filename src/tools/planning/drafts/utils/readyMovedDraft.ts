import { assemble } from "@auaust/toolkit/array";

import { headerPlaceholder } from "#tools/planning/drafts/constants";
import { findDraftContract } from "#tools/planning/drafts/utils/findDraftContract.ts";
import { readDraftHeader } from "#tools/planning/drafts/utils/readDraftHeader.ts";
import { locateDraft } from "#tools/planning/reads";
import type { DraftsContext, OpenedDraft } from "#tools/planning/drafts/types";

/**
 * Gives the draft of a published issue moved from `current` to `target` what its
 * publish then asks: `why` it moved, and a header line only under a parent.
 *
 * @returns What is left to write in the drafts.
 */
export function readyMovedDraft(
  draft: OpenedDraft,
  {
    target,
    current,
    why,
  }: {
    target: string | undefined;
    current: string | undefined;
    why: string | undefined;
  },
  { contractNames }: DraftsContext,
): readonly string[] {
  const explained = current === undefined
    ? []
    : assemble([current], target !== undefined && [draft.stem]);

  if (why !== undefined && explained.includes(draft.stem)) {
    draft.manifest.set("resplit", why);
  }

  const lines = why === undefined && explained.length > 0
    ? [
        `Set \`resplit\` to why it moved in ${explained.map(locateDraft).join(" and ")}`,
      ]
    : [];

  if (findDraftContract(draft.manifest, contractNames)?.hasHeader !== true) {
    return lines;
  }

  const header = readDraftHeader(draft.body);

  if (target === undefined) {
    draft.body = draft.body.replace(header ?? "", "").trimStart();

    return lines;
  }

  if (header === undefined) {
    draft.body = `${headerPlaceholder}\n\n${draft.body}`;
  }

  return [
    ...lines,
    `${draft.stem}: in ${locateDraft(draft.stem)}, write the header line for ${target}${header === undefined ? "" : `, now \`${header}\``}`,
  ];
}
