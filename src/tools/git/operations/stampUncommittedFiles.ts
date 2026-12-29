import { lstat } from "node:fs/promises";
import { join } from "node:path";

import { isMissingError } from "#foundation/filesystem";
import { runGit } from "#tools/git/operations/runGit.ts";
import { splitNul } from "#tools/git/utils/splitNul.ts";
import type { Directory, File } from "#types";

const statusPrefix = "XY ".length;

async function stampFile(path: File): Promise<string> {
  try {
    const { ctimeNs, size } = await lstat(path, { bigint: true });

    return `${ctimeNs}:${size}`;
  } catch (error) {
    if (isMissingError(error)) {
      return "removed";
    }

    throw error;
  }
}

/**
 * The uncommitted files of the checkout at `root`, untracked and removed ones
 * included, by path relative to it, each with a stamp every write renews.
 *
 * @throws {Error} When git fails, such as outside a repository.
 */
export async function stampUncommittedFiles(
  root: Directory,
): Promise<Readonly<Record<File, string>>> {
  const output = await runGit(root, [
    "--no-optional-locks",
    "status",
    "--porcelain=v1",
    "-z",
    "--no-renames",
    "--untracked-files=all",
  ]);

  const files = splitNul(output).map((entry) => entry.slice(statusPrefix));

  return Object.fromEntries(
    await Promise.all(
      files.map(async (file) => {
        return [file, await stampFile(join(root, file))] as const;
      }),
    ),
  );
}
