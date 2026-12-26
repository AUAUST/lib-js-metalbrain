import { entries, record } from "@auaust/toolkit/object";

import {
  createGithubClient,
  fetchSnapshotLabels,
} from "#metalbrain/planning/issues/api";
import { findDraftRepository } from "#metalbrain/planning/issues/drafts/utils/findDraftRepository.ts";
import type { DraftsContext } from "#metalbrain/planning/issues/drafts/types";

/**
 * `context` with the labels its snapshot withholds of the repositories of `stems`,
 * read from GitHub and written nowhere.
 */
export async function fetchWithheldLabels(
  context: DraftsContext,
  stems: Iterable<string>,
): Promise<DraftsContext> {
  const targets = new Set(
    [...stems].map((stem) => findDraftRepository(stem, context)),
  );

  const { snapshot } = context;

  const withheld = entries(snapshot.repositories).filter(([, entry]) => {
    return entry.labels === undefined && targets.has(entry.repository);
  });

  if (withheld.length === 0) {
    return context;
  }

  const client = await createGithubClient();

  const fetched = await Promise.all(
    withheld.map(async ([short, entry]) => {
      const labels = await fetchSnapshotLabels(client, entry.repository);

      return [short, { ...entry, labels }] as const;
    }),
  );

  return {
    ...context,
    snapshot: {
      ...snapshot,
      repositories: { ...snapshot.repositories, ...record(fetched) },
    },
  };
}
