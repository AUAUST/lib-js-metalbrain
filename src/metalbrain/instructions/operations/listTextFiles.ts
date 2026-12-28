import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { looseObject, parse, string } from "valibot";

import { listDataFiles } from "#foundation/data";
import { projectOwner } from "#metalbrain/instructions/constants";
import { formatTextReference } from "#metalbrain/instructions/utils/formatTextReference.ts";
import { getTextsSubpath } from "#metalbrain/instructions/utils/getTextsSubpath.ts";

const manifestSchema = looseObject({ name: string() });

async function listProjectFiles(origin: URL, directory: string) {
  const url = new URL(`${directory}/`, origin);

  if (!existsSync(url)) {
    return [];
  }

  const found = await readdir(url, { withFileTypes: true });

  return found
    .filter((entry) => {
      return entry.isFile() && entry.name.endsWith(".md");
    })
    .map(({ name }) => {
      return {
        file: fileURLToPath(new URL(name, url)),
        specifier: formatTextReference(projectOwner, `${directory}/${name}`),
      };
    });
}

/**
 * The Markdown texts of `origin` in `directory`, such as `rules`, or in the
 * directory `within` it, each with the reference naming it: those a package
 * exports, or, without a manifest, those of the project's own directory.
 */
export async function listTextFiles(
  origin: URL,
  directory: string,
  options: { readonly within?: string } = {},
) {
  const manifestUrl = new URL("package.json", origin);

  if (!existsSync(manifestUrl)) {
    const { within } = options;

    return listProjectFiles(
      origin,
      within === undefined ? directory : `${directory}/${within}`,
    );
  }

  const {
    name,
  } = parse(manifestSchema, JSON.parse(await readFile(manifestUrl, "utf-8")));

  return listDataFiles(
    origin,
    `${getTextsSubpath(name)}/${directory}/*.md`,
    options,
  );
}
