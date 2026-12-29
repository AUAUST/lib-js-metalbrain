import { stat } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

import { isMissingError } from "#foundation/filesystem";
import type { Directory } from "#types";

// @debt restates `gitDirectory` of `git`, kept out so hooks load one module less
const gitEntry = ".git";

/**
 * The checkout holding `directory`, with whether it is a linked worktree;
 * `undefined` outside a repository.
 */
export async function findCheckout(
  directory: Directory,
): Promise<{ root: Directory; linked: boolean } | undefined> {
  for (let current = resolve(directory); ; current = dirname(current)) {
    try {
      const entry = await stat(join(current, gitEntry));

      return { root: current, linked: entry.isFile() };
    } catch (error) {
      if (!isMissingError(error)) {
        throw error;
      }
    }

    if (dirname(current) === current) {
      return;
    }
  }
}
