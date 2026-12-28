import { basename } from "node:path";

import { readDraft } from "#tools/planning/drafts/operations/readDraft.ts";
import {
  draftExtension,
  issueDraftsDirectory,
} from "#tools/planning/reads/constants";
import type { Filesystem } from "#project/files";
import type { Draft } from "#tools/planning/drafts/types";

async function readKnownDraft(filesystem: Filesystem, file: string) {
  try {
    return await readDraft(filesystem, file);
  } catch {
    return;
  }
}

export async function readLocalDrafts(
  filesystem: Filesystem,
): Promise<ReadonlyMap<string, Draft | undefined>> {
  const files = await filesystem.glob(
    `${issueDraftsDirectory}*${draftExtension}`,
  );

  const drafts = await Promise.all(
    files.map(async (file) => {
      return [
        basename(file).slice(0, -draftExtension.length),
        await readKnownDraft(filesystem, file),
      ] as const;
    }),
  );

  return new Map(drafts);
}
