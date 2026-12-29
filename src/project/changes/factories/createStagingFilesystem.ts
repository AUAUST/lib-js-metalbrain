import {
  glob as globFiles,
  mkdir,
  readdir,
  rm,
  rmdir,
  stat,
  writeFile,
} from "node:fs/promises";
import { dirname, matchesGlob } from "node:path";

import { toArray } from "@auaust/toolkit";
import { flat, sort } from "@auaust/toolkit/array";
import { concat, map, unique } from "@auaust/toolkit/iterable";
import { freeze } from "@auaust/toolkit/object";

import {
  createEntryLocator,
  isMissingError,
  joinLocated,
  readTextFile,
  relativeWithin,
  resolveWithin,
} from "#foundation/filesystem";
import type { StagingFilesystem } from "#project/changes/apis";
import type { SyncResult, SyncResults } from "#project/changes/types";
import type { Directory, File, Files, Glob, Globs } from "#types";

interface Backup {
  path: File;
  original: string | undefined;
}

async function restore({ path, original }: Backup) {
  if (original === undefined) {
    await rm(path, {
      force: true,
    });
  } else {
    await writeFile(path, original);
  }
}

async function removeEmptyParents(root: Directory, file: File) {
  for (
    let directory = dirname(file);
    directory !== "." && directory !== "";
    directory = dirname(directory)
  ) {
    const path = resolveWithin(root, directory);

    try {
      const entries = await readdir(path);

      if (entries.length > 0) {
        return;
      }
    } catch (error) {
      if (isMissingError(error)) {
        return;
      }

      throw error;
    }

    await rmdir(path);
  }
}

async function readEntries(path: string) {
  try {
    return await readdir(path, { withFileTypes: true });
  } catch (error) {
    if (isMissingError(error)) {
      return [];
    }

    throw error;
  }
}

function isBelow(directory: File, file: File): boolean {
  return directory === "" || file.startsWith(`${directory}/`);
}

/**
 * Starts with nothing staged; each file is read from disk once, then served from
 * memory, so edits made outside it go unseen.
 */
export function createStagingFilesystem(root: Directory): StagingFilesystem {
  const contents = new Map<File, string | undefined>();
  const originals = new Map<File, string | undefined>();

  function locate(file: File): File {
    return relativeWithin(root, file);
  }

  async function readLocated(file: File): Promise<string | undefined> {
    if (!contents.has(file)) {
      const content = await readTextFile(resolveWithin(root, file));

      if (!contents.has(file)) {
        contents.set(file, content);
      }
    }

    return contents.get(file);
  }

  function read(file: File): Promise<string | undefined> {
    return readLocated(locate(file));
  }

  async function exists(file: File): Promise<boolean> {
    return (await read(file)) !== undefined;
  }

  function holdsStaged(directory: File): boolean {
    return contents.entries().some(([file, content]) => {
      return content !== undefined && isBelow(directory, file);
    });
  }

  async function isDirectory(directory: Directory): Promise<boolean> {
    const located = locate(directory);

    if (holdsStaged(located)) {
      return true;
    }

    try {
      const stats = await stat(resolveWithin(root, directory));

      return stats.isDirectory();
    } catch (error) {
      if (isMissingError(error)) {
        return false;
      }

      throw error;
    }
  }

  async function stage(file: File, content: string | undefined) {
    const located = locate(file);

    const current = await readLocated(located);

    if (!originals.has(located)) {
      originals.set(located, current);
    }

    contents.set(located, content);

    if (originals.get(located) === content) {
      originals.delete(located);
    }
  }

  function write(file: File, content: string): Promise<void> {
    return stage(file, content);
  }

  function remove(file: File): Promise<void> {
    return stage(file, undefined);
  }

  function isPresent(file: File): boolean {
    return !contents.has(file) || contents.get(file) !== undefined;
  }

  async function glob(patterns: Glob | Globs): Promise<Files> {
    const globs = toArray(patterns);

    const found = map(
      await Array.fromAsync(
        globFiles(globs, {
          cwd: root,
          withFileTypes: true,
        }),
      ),
      createEntryLocator(root),
    );

    const created = originals.keys().filter((file) => {
      return globs.some((pattern) => matchesGlob(file, pattern));
    });

    return sort(toArray(unique(concat(found, created)))).filter(isPresent);
  }

  async function listOnDisk(directory: File): Promise<Files> {
    const entries = await readEntries(resolveWithin(root, directory));

    const listed = await Promise.all(
      entries.map(async (entry): Promise<Files> => {
        const path = joinLocated(directory, entry.name);

        return entry.isDirectory() ? listOnDisk(path) : [path];
      }),
    );

    return flat(listed);
  }

  async function list(directory: Directory): Promise<Files> {
    const located = locate(directory);

    const found = await listOnDisk(located);

    const staged = contents.keys().filter((file) => isBelow(located, file));

    return sort(toArray(unique(concat(found, staged)))).filter(isPresent);
  }

  function changes(): SyncResults {
    return toArray(
      map(originals, ([file, original]): SyncResult => {
        return {
          file,
          status: contents.get(file) === undefined
            ? "deleted"
            : original === undefined
              ? "created"
              : "synced",
        };
      }),
    );
  }

  function discard(): SyncResults {
    const discarded = changes();

    for (const [file, original] of originals) {
      contents.set(file, original);
    }

    originals.clear();

    return discarded;
  }

  async function flush(): Promise<SyncResults> {
    const results: SyncResult[] = [];
    const backups: Backup[] = [];

    try {
      for (const result of changes()) {
        const path = resolveWithin(root, result.file);

        await mkdir(dirname(path), {
          recursive: true,
        });

        backups.push({
          path,
          original: await readTextFile(path),
        });

        const content = contents.get(result.file);

        if (content === undefined) {
          await rm(path, { force: true });
        } else {
          await writeFile(path, content);
        }

        results.push(result);
      }
    } catch (error) {
      for (const backup of backups.toReversed()) {
        await restore(backup);
      }

      throw error;
    }

    for (const { file, status } of results) {
      if (status === "deleted") {
        await removeEmptyParents(root, file);
      }
    }

    originals.clear();

    return results;
  }

  return freeze({
    read,
    exists,
    isDirectory,
    write,
    remove,
    glob,
    list,
    changes,
    discard,
    flush,
  });
}
