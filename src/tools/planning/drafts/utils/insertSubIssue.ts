import { isMap, isSeq } from "yaml";

import { toDraftReference } from "#foundation/references";
import { findDraftContract } from "#tools/planning/drafts/utils/findDraftContract.ts";
import { findSubIssue } from "#tools/planning/drafts/utils/findSubIssue.ts";
import { resolveReferenceStem } from "#tools/planning/drafts/utils/resolveReferenceStem.ts";
import { locateDraft } from "#tools/planning/reads";
import type { Draft, DraftsContext } from "#tools/planning/drafts/types";

/**
 * Lists the issue at `stem` among the sub-issues of `parent`, last or after
 * the one `after` names, keeping the gist and sections of `entry`, its place
 * in another Roadmap.
 *
 * @throws {Error} When `after` names none of them.
 */
export function insertSubIssue(
  parent: { readonly stem: string; readonly manifest: Draft["manifest"] },
  stem: string,
  { after, entry }: { after?: string | undefined; entry?: unknown },
  context: DraftsContext,
): void {
  const { manifest } = parent;

  const file = locateDraft(parent.stem);

  const subIssues = manifest.get("subIssues", true);

  if (subIssues !== undefined && !isSeq(subIssues)) {
    throw new Error(`\`subIssues\` of ${file} is not a list`);
  }

  const items = subIssues?.items ?? [];

  const previous = after === undefined
    ? undefined
    : findSubIssue(items, resolveReferenceStem(after, context), context);

  if (after !== undefined && previous === -1) {
    throw new Error(
      `--after ${after}: ${toDraftReference(resolveReferenceStem(after, context))} is not in \`subIssues\` of ${file}`,
    );
  }

  const reference = toDraftReference(stem);

  const roadmap = (
    findDraftContract(manifest, context.contractNames)?.subIssues === "roadmap"
  );

  const listed = roadmap
    ? isMap(entry)
      ? entry
      : manifest.createNode({
          ref: reference,
          gist: "",
          sections: [],
        })
    : manifest.createNode(reference);

  const place = previous === undefined ? items.length : previous + 1;

  manifest.set(
    "subIssues",
    manifest.createNode([
      ...items.slice(0, place),
      listed,
      ...items.slice(place),
    ]),
  );
}
