import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

import { hooksExtension } from "#hooks/constants";
import { isMissingFile } from "#hooks/utils/isMissingFile.ts";
import { parseHookCall } from "#hooks/utils/parseHookCall.ts";
import type { HookCall } from "#hooks/types";
import type { Directory } from "#types";

/**
 * The hook calls recorded in a session's stats `directory`, each with its agent,
 * none for a missing directory; a line cut short is skipped.
 */
export async function readHookCalls(
  directory: Directory,
): Promise<readonly (HookCall & { readonly agent: string })[]> {
  const files = await readdir(directory).catch((error: unknown) => {
    if (isMissingFile(error)) {
      return [];
    }

    throw error;
  });

  const calls = await Promise.all(
    files
      .filter((file) => file.endsWith(hooksExtension))
      .map(async (file) => {
        const text = await readFile(join(directory, file), "utf-8");

        const agent = file.slice(0, -hooksExtension.length);

        return text.split("\n").flatMap((line) => {
          const call = parseHookCall(line);

          return call === undefined ? [] : { ...call, agent };
        });
      }),
  );

  return calls.flat();
}
