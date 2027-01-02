import { isArray, isPlainObject, isString } from "@auaust/toolkit";
import { assemble } from "@auaust/toolkit/array";
import { entries } from "@auaust/toolkit/object";

import { parseStem } from "#foundation/references";
import { validate } from "#foundation/validation";
import {
  fetchIssue,
  findLostEntries,
  isSameIssue,
} from "#tools/planning/contract";
import { readDraft } from "#tools/planning/drafts/operations/readDraft.ts";
import { createManifestSchema } from "#tools/planning/drafts/utils/createManifestSchema.ts";
import { findMiscitedParts } from "#tools/planning/drafts/utils/findMiscitedParts.ts";
import { findPublishedLocation } from "#tools/planning/drafts/utils/findPublishedLocation.ts";
import { listDraftReferences } from "#tools/planning/drafts/utils/listDraftReferences.ts";
import { locateFetchedIssue } from "#tools/planning/drafts/utils/locateFetchedIssue.ts";
import { mergeDraftBody } from "#tools/planning/drafts/utils/mergeDraftBody.ts";
import { mergeDraftManifest } from "#tools/planning/drafts/utils/mergeDraftManifest.ts";
import { readIssueManifest } from "#tools/planning/drafts/utils/readIssueManifest.ts";
import { toDraftBody } from "#tools/planning/drafts/utils/toDraftBody.ts";
import { locateDraft, resolveStem } from "#tools/planning/reads";
import type { Publication, PublishedDraft } from "#tools/planning/drafts/types";

type Manifest = Readonly<Record<string, unknown>>;

function toManifest(value: unknown): Manifest {
  return isPlainObject(value) ? value : {};
}

function listClaimedReferences(value: unknown) {
  return (isArray(value) ? value : []).map((entry: unknown) => {
    if (isString(entry)) {
      return entry;
    }

    return isPlainObject(entry) && isString(entry.ref) ? entry.ref : "";
  });
}

function createBodyNormalizer({ host }: Publication, draft: PublishedDraft) {
  const path = locateDraft(draft.stem);

  return async (body: string) => {
    const formatted = await host.settler.formatContent(body, path);

    return formatted === undefined ? body : formatted.trim();
  };
}

async function checkSegment(
  { drafts, context, lookup }: Publication,
  draft: PublishedDraft,
  base: Manifest,
) {
  const changes = (
    draft.meaning === "segment" &&
    draft.manifest.subIssues !== undefined &&
    listDraftReferences(draft.manifest.subIssues).join(",") !==
      listClaimedReferences(base.subIssues).join(",")
  );

  const parent = draft.remote?.parent;

  if (!changes || parent === undefined) {
    return [];
  }

  const { type } = await lookup.find(parent);

  const outside = (
    type === context.contractNames.types.plan &&
    !drafts.some(({ stem }) => {
      const parsed = parseStem(stem);

      return (
        parsed?.kind === "issue" &&
        isSameIssue(
          {
            repository: resolveStem(parsed, context).repository,
            number: parsed.number,
          },
          parent,
        )
      );
    })
  );

  return outside
    ? [
        `${draft.stem}: changes the Segment's \`subIssues\` while the plan holding it is outside the set: publish them together`,
      ]
    : [];
}

export async function fetchPublishedDraft(
  publication: Publication,
  draft: PublishedDraft,
): Promise<readonly string[]> {
  const { host, context, numbers } = publication;

  const { access, target } = draft;

  const { number } = findPublishedLocation(draft, context, numbers);

  const file = locateFetchedIssue(draft.stem);

  const fetched = await readDraft(host.workspace.filesystem, file);

  if (fetched === undefined) {
    return [
      `${draft.stem}: no fetched copy at ${file}: claim ${draft.stem} again`,
    ];
  }

  const remote = await fetchIssue(access, number);

  draft.remote = remote;

  const base = toManifest(fetched.manifest.toJS());

  const normalize = createBodyNormalizer(publication, draft);

  // @debt The merge returns the formatted remote body, so publishing a draft whose body is unchanged can rewrite GitHub's body with formatter-only changes.

  const published = await normalize(
    toDraftBody(remote.body, access.repository, context, draft.contract),
  );

  const merge = mergeDraftBody({
    base: await normalize(
      toDraftBody(fetched.body, access.repository, context, draft.contract),
    ),
    remote: published,
    local: await normalize(draft.draft.body),
  });

  const { manifest, conflicts } = mergeDraftManifest(
    {
      base,
      remote: readIssueManifest(remote, target, context),
      local: toManifest(draft.draft.manifest.toJS()),
    },
    context.contractNames,
  );

  const lines = assemble(
    merge.conflicts,
    conflicts.map((key) => `\`${key}\``),
  ).map((part) => {
    return `${draft.stem}: ${part} changed both in the draft and on GitHub since the claim: set it as GitHub holds it, publish, then change it again`;
  });

  const lost = merge.conflicts.length > 0
    ? []
    : findLostEntries(published, merge.body);

  const miscited = findMiscitedParts(
    draft.stem,
    merge.renumbered,
    publication.drafts,
  );

  if (lines.length > 0 || lost.length > 0 || miscited.length > 0) {
    return [
      ...lines,
      ...lost.map((message) => `${draft.stem}: ${message}`),
      ...miscited,
    ];
  }

  draft.body = merge.body;

  draft.renumbered = merge.renumbered;

  for (const [key, value] of entries(manifest)) {
    draft.draft.manifest.set(key, draft.draft.manifest.createNode(value));
  }

  draft.manifest = validate(
    createManifestSchema(
      context.snapshot,
      access.repository,
      context.contractNames,
    ),
    manifest,
    `merged manifest of ${draft.stem}`,
  );

  return checkSegment(publication, draft, base);
}
