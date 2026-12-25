import { isString } from "@auaust/toolkit";

import { renderReference } from "#foundation/references";
import { fetchLinkedIssues } from "#metalbrain/planning/issues/api";
import {
  isSameIssue,
  parseIssueBody,
  renderExternalWriteMarker,
  renderHeader,
  renderRoadmap,
  type IssueLocation,
  type RoadmapEntry,
} from "#metalbrain/planning/issues/contract";
import { roadmapSection } from "#metalbrain/planning/issues/contract/constants";
import { findPublishedLocation } from "#metalbrain/planning/issues/drafts/utils/findPublishedLocation.ts";
import { insertSection } from "#metalbrain/planning/issues/drafts/utils/insertSection.ts";
import { isExternalWrite } from "#metalbrain/planning/issues/drafts/utils/isExternalWrite.ts";
import { listDraftReferences } from "#metalbrain/planning/issues/drafts/utils/listDraftReferences.ts";
import { readDraftHeader } from "#metalbrain/planning/issues/drafts/utils/readDraftHeader.ts";
import { renderDraftReferences } from "#metalbrain/planning/issues/drafts/utils/renderDraftReferences.ts";
import { resolveIssueLocation } from "#metalbrain/planning/issues/drafts/utils/resolveIssueLocation.ts";
import { splitBodySections } from "#metalbrain/planning/issues/drafts/utils/splitBodySections.ts";
import type {
  Publication,
  PublishedDraft,
} from "#metalbrain/planning/issues/drafts/types";

async function listMembers(
  { context, client, lookup, drafts, numbers }: Publication,
  location: IssueLocation,
): Promise<readonly IssueLocation[]> {
  const local = drafts.find((draft) => {
    return isSameIssue(
      findPublishedLocation(draft, context, numbers),
      location,
    );
  });

  if (local !== undefined) {
    return local.meaning === "segment"
      ? listDraftReferences(local.manifest.subIssues).map((reference) => {
          return resolveIssueLocation(reference, context, numbers);
        })
      : [];
  }

  const { type } = await lookup.find(location);

  if (type !== context.contractNames.types.segment) {
    return [];
  }

  return fetchLinkedIssues(client, location, "sub-issues");
}

async function renderBodyHeader(
  { body, contract, ancestors, access }: PublishedDraft,
  { host, context, numbers }: Publication,
) {
  const rendered = renderDraftReferences(
    body,
    access.repository,
    context,
    numbers,
  );

  if (contract?.hasHeader !== true) {
    return rendered;
  }

  const header = readDraftHeader(rendered);

  const chain = header === undefined
    ? []
    : ancestors.map((reference) => {
        return renderReference(
          resolveIssueLocation(reference, context, numbers),
          access.repository,
        );
      });

  const marker = isExternalWrite(access.repository, context.repository)
    ? [
        renderExternalWriteMarker(
          await host.disclosure.nameOrigin(access.repository),
        ),
        "",
      ]
    : [];

  if (chain.length === 0 && marker.length === 0) {
    return rendered;
  }

  const [, ...sections] = splitBodySections(rendered);

  const headerLines = chain.length === 0 || header === undefined
    ? []
    : [renderHeader(chain, header), ""];

  return [...marker, ...headerLines, ...sections.flatMap(({ lines }) => lines)]
    .join("\n")
    .trimEnd();
}

async function renderBody(
  publication: Publication,
  draft: PublishedDraft,
): Promise<string> {
  const { contract, manifest, access } = draft;

  const { context, numbers } = publication;

  const body = await renderBodyHeader(draft, publication);

  if (contract?.subIssues !== "roadmap" || manifest.subIssues === undefined) {
    return body;
  }

  const located = manifest.subIssues
    .filter((entry): entry is RoadmapEntry => !isString(entry))
    .map((entry) => {
      return {
        entry,
        location: resolveIssueLocation(entry.ref, context, numbers),
      };
    });

  const entries = located.map(({ entry, location }) => {
    return {
      ...entry,
      ref: renderReference(location, access.repository),
      gist: renderDraftReferences(
        entry.gist,
        access.repository,
        context,
        numbers,
      ),
    };
  });

  const members = new Map(
    await Promise.all(
      located.map(async ({ location }) => {
        const children = await listMembers(publication, location);

        return [
          renderReference(location, access.repository),
          children.map((child) => {
            return renderReference(child, access.repository);
          }),
        ] as const;
      }),
    ),
  );

  const headings = parseIssueBody(body).sections.map(({ name }) => name);

  return insertSection(
    body,
    roadmapSection,
    renderRoadmap(entries, headings, members),
    contract.sections,
  );
}

/**
 * The body `draft` publishes, its references resolved, its header and
 * roadmap rendered.
 *
 * @throws {Error} When it references a repository its own may not, such as one
 * of a Segment's published children.
 */
export async function renderPublishedBody(
  publication: Publication,
  draft: PublishedDraft,
): Promise<string> {
  const text = await renderBody(publication, draft);

  const refusal = await publication.host.disclosure.findRefusal(
    `${draft.stem}: the published body`,
    { text },
    draft.access.repository,
  );

  if (refusal !== undefined) {
    throw new Error(refusal);
  }

  return text;
}
