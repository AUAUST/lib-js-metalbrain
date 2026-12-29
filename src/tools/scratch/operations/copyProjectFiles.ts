import { lstat, mkdir, readlink, symlink } from "node:fs/promises";
import { dirname, join } from "node:path";

import { isMissingError } from "#foundation/filesystem";
import { listProjectFiles } from "#tools/git";
import { cloneFiles } from "#tools/scratch/operations/cloneFiles.ts";
import type { Directory } from "#types";

type EntryKind = "directory" | "file" | "link";

async function readEntryKind(path: string): Promise<EntryKind | undefined> {
  try {
    const stats = await lstat(path);

    if (stats.isSymbolicLink()) {
      return "link";
    }

    return stats.isDirectory() ? "directory" : "file";
  } catch (error) {
    if (isMissingError(error)) {
      return;
    }

    throw error;
  }
}

/**
 * Copies into the empty directory `target` the files under `source` that git
 * tracks or would track, as they are on disk, cloning them copy-on-write where
 * the volume allows it. Returns the nested repositories it left out, by path
 * relative to `source`.
 *
 * @throws When git cannot list `source`, or a copy fails, once none is running.
 */
export async function copyProjectFiles(
  source: Directory,
  target: Directory,
): Promise<readonly string[]> {
  const paths = await listProjectFiles(source);

  const found = await Promise.all(
    paths.map(async (path) => {
      return { path, kind: await readEntryKind(join(source, path)) };
    }),
  );

  function listKind(kind: EntryKind): readonly string[] {
    return found.filter((entry) => entry.kind === kind).map(({ path }) => path);
  }

  const files = listKind("file");
  const links = listKind("link");

  const parents = new Set([...files, ...links].map((path) => dirname(path)));

  for (const parent of parents) {
    await mkdir(join(target, parent), { recursive: true });
  }

  await cloneFiles(source, target, files);

  for (const path of links) {
    await symlink(await readlink(join(source, path)), join(target, path));
  }

  return listKind("directory");
}
