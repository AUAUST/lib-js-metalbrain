import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { basename } from "node:path";
import { fileURLToPath } from "node:url";

import { looseObject, parse, string } from "valibot";

import { toCamelCase, toKebabCase } from "@auaust/toolkit/string";

import { listDataFiles } from "#foundation/data";
import {
  documentDefinitionsFolder,
  projectOwner,
  sharedFilesKind,
} from "#instructions/constants";
import { formatTextReference } from "#instructions/utils/formatTextReference.ts";
import { getTextsSubpath } from "#instructions/utils/getTextsSubpath.ts";

const manifestSchema = looseObject({ name: string() });

/**
 * The texts of the folder at `origin`, named by their files for the project's
 * own; a definitions folder of the package `owner` names its files in camelCase
 * and its documents by their role.
 */
async function listFolderFiles(
  origin: URL,
  directory: string,
  { within, owner }: { within?: string | undefined; owner: string },
) {
  const isProject = owner === projectOwner;
  const nested = within === undefined ? "" : `${within}/`;

  const folder = !isProject && directory === sharedFilesKind
    ? documentDefinitionsFolder
    : directory;

  const url = new URL(
    `${folder}/${
      isProject
        ? nested
        : nested
            .split("/")
            .map((part) => {
              return toCamelCase(part);
            })
            .join("/")
    }`,
    origin,
  );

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
        specifier: formatTextReference(
          owner,
          `${directory}/${nested}${isProject ? name : `${toKebabCase(basename(name, ".md"))}.md`}`,
        ),
      };
    });
}

/**
 * The Markdown texts of `origin` in `directory`, such as `rules`, or in the
 * directory `within` it, each with the reference naming it: those a package
 * exports, or, without a manifest, those of the folder of `owner`, the
 * project without one.
 */
export async function listTextFiles(
  origin: URL,
  directory: string,
  {
    within,
    owner = projectOwner,
  }: {
    readonly within?: string | undefined;
    readonly owner?: string | undefined;
  } = {},
) {
  const manifestUrl = new URL("package.json", origin);

  if (!existsSync(manifestUrl)) {
    return listFolderFiles(origin, directory, { within, owner });
  }

  const {
    name,
  } = parse(manifestSchema, JSON.parse(await readFile(manifestUrl, "utf-8")));

  return listDataFiles(
    origin,
    `${getTextsSubpath(name)}/${directory}/*.md`,
    within === undefined ? {} : { within },
  );
}
