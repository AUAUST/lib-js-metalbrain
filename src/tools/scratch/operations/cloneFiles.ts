import { constants, copyFile, rm, stat } from "node:fs/promises";
import { basename, dirname, join } from "node:path";

import { createExecutable } from "@auaust/extendo/executables";
import { chunk } from "@auaust/toolkit/array";

import type { Directory, File } from "#types";

const filesPerRun = 500;

const parallelRuns = 16;

const systemCopy = createExecutable("/bin/cp");

async function settleAll(tasks: readonly Promise<unknown>[]): Promise<void> {
  const results = await Promise.allSettled(tasks);

  const failure = results.find((result) => result.status === "rejected");

  if (failure !== undefined) {
    throw failure.reason;
  }
}

async function copyInto(
  directory: Directory,
  files: readonly File[],
): Promise<void> {
  await settleAll(
    files.map(async (file) => {
      const target = join(directory, basename(file));

      await rm(target, { force: true });

      await copyFile(file, target, constants.COPYFILE_FICLONE);
    }),
  );
}

async function cloneInto(
  directory: Directory,
  files: readonly File[],
): Promise<void> {
  try {
    await systemCopy(["-c", ...files, directory]);
  } catch {
    await copyInto(directory, files);
  }
}

// @debt Node's `COPYFILE_FICLONE` copies in full on macOS, seen on Node 24.24 with libuv 1.53, so macOS clones through `cp -c`; once Node clones there, `copyFile` alone does
async function clonesThroughSystem(
  source: Directory,
  target: Directory,
): Promise<boolean> {
  if (process.platform !== "darwin") {
    return false;
  }

  const [from, to] = await Promise.all([stat(source), stat(target)]);

  return from.dev === to.dev;
}

/**
 * Copies `files`, paths relative to `source`, to the same paths under `target`,
 * whose directories exist, copy-on-write where the volume allows it.
 *
 * @throws When a copy fails, once none is running.
 */
export async function cloneFiles(
  source: Directory,
  target: Directory,
  files: readonly File[],
): Promise<void> {
  const copy = (await clonesThroughSystem(source, target))
    ? cloneInto
    : copyInto;

  const groups = Map.groupBy(files, (file) => dirname(file));

  const runs = [...groups].flatMap(([directory, grouped]) => {
    return chunk(grouped, filesPerRun).map((part) => {
      return {
        directory: join(target, directory),
        files: part.map((file) => join(source, file)),
      };
    });
  });

  for (const batch of chunk(runs, parallelRuns)) {
    await settleAll(batch.map((run) => copy(run.directory, run.files)));
  }
}
