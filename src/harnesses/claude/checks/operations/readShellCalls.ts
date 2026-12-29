import { readdir } from "node:fs/promises";
import { join } from "node:path";

import { isMissingError, readTextFile } from "#foundation/filesystem";
import { parseShellCall } from "#harnesses/claude/checks/utils/parseShellCall.ts";
import type { ShellCall } from "#harnesses/claude/checks/types";
import type { Directory, File, Files } from "#types";

async function listCallFiles(directory: Directory): Promise<Files> {
  try {
    return await readdir(directory);
  } catch (error) {
    if (isMissingError(error)) {
      return [];
    }

    throw error;
  }
}

/**
 * The shell calls recorded in `directory`, each with its file, leaving out the
 * temporary files of calls being written.
 */
export async function readShellCalls(
  directory: Directory,
): Promise<readonly { readonly path: File; readonly call: ShellCall }[]> {
  const names = await listCallFiles(directory);

  const calls = await Promise.all(
    names
      .filter((name) => !name.includes("."))
      .map(async (name) => {
        const path = join(directory, name);

        const content = await readTextFile(path);

        return content === undefined
          ? undefined
          : { path, call: parseShellCall(content, path) };
      }),
  );

  return calls.filter((call) => call !== undefined);
}
