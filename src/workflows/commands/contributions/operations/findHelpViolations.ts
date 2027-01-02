import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import { getDotPath, safeParse } from "valibot";

import { get } from "@auaust/toolkit/object";

import { packageJsonFile } from "#foundation/data/constants";
import { parseJson } from "#foundation/json";
import { helpManifestKey, helpStatement } from "#instructions";
import type { Directory } from "#types";

/**
 * Finds, in the tests of the package at `root`, what is wrong with the statement
 * its `package.json` makes under `metalbrain` of when it helps, a missing one
 * included: projects installing it ignore a wrong one without a word.
 *
 * @throws {Error} The package has no readable `package.json`.
 */
export async function findHelpViolations({
  root,
}: {
  /**
   * The directory holding the `package.json` checked.
   */
  readonly root: Directory;
}): Promise<readonly string[]> {
  const file = resolve(root, packageJsonFile);
  const manifest = parseJson(await readFile(file, "utf-8"), file);

  const {
    issues = [],
  } = safeParse(helpStatement, get(manifest, helpManifestKey));

  return issues.map((issue) => {
    const path = [helpManifestKey, getDotPath(issue)].filter(Boolean).join(".");

    return `${packageJsonFile}: \`${path}\`: ${issue.message}`;
  });
}
