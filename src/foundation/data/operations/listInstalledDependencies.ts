import { readFile, realpath } from "node:fs/promises";
import { dirname, resolve } from "node:path";

import { is } from "valibot";

import { packageNameSchema } from "@auaust/nexus/extensions/schemas";
import { filterMap } from "@auaust/toolkit/array";
import { get } from "@auaust/toolkit/object";

import { packageJsonFile } from "#foundation/data/constants";
import { findInstalledManifest } from "#foundation/data/operations/findInstalledManifest.ts";
import { listManifestDependencies } from "#foundation/data/utils/listManifestDependencies.ts";
import { readTextFile } from "#foundation/filesystem";
import { parseJson } from "#foundation/json";
import type { InstalledDependency } from "#foundation/data/types";
import type { Directory, File, PackageName } from "#types";

/**
 * A package named by the one in the directory `from`.
 */
interface Dependency {
  readonly name: PackageName;
  readonly from: Directory;
}

async function locateManifest({
  name,
  from,
}: Dependency): Promise<File | undefined> {
  try {
    const manifest = findInstalledManifest(from, name, {
      selfReference: false,
    });

    return manifest === undefined ? undefined : await realpath(manifest);
  } catch {
    return;
  }
}

async function readManifest(file: File): Promise<unknown> {
  try {
    return parseJson(await readFile(file, "utf-8"), file);
  } catch {
    return;
  }
}

// @debt only the manifest at the root starts the walk, so what the other members of a monorepo alone install is never listed
/**
 * Every package installed for the project at `root`, through others or not, the
 * closest first, found by following manifests without running any package's code;
 * one whose manifest cannot be read is left out.
 *
 * @throws {Error} The project's own manifest is invalid.
 */
export async function listInstalledDependencies(
  root: Directory,
): Promise<readonly InstalledDependency[]> {
  const ownFile = resolve(root, packageJsonFile);

  const content = await readTextFile(ownFile);

  if (content === undefined) {
    return [];
  }

  const own = parseJson(content, ownFile);
  const { required, optional } = listManifestDependencies(own);

  const developed = listManifestDependencies({
    dependencies: get(own, "devDependencies"),
  }).required;

  const named = new Set([...required, ...developed, ...optional]);
  const visited = new Set([await realpath(ownFile)]);
  const installed: InstalledDependency[] = [];
  const skippable: Dependency[] = [];

  async function visitLevel(
    dependencies: readonly Dependency[],
    isRequired: boolean,
  ): Promise<readonly Dependency[]> {
    const files = await Promise.all(dependencies.map(locateManifest));

    const found = new Map(
      filterMap(files, (file, index) => {
        const dependency = dependencies[index];

        return file === undefined ||
          dependency === undefined ||
          visited.has(file)
          ? undefined
          : ([file, dependency] as const);
      }),
    );

    const manifests = await Promise.all(
      [...found].map(async ([file, { name, from }]) => {
        visited.add(file);

        return {
          name,
          from,
          directory: dirname(file),
          manifest: await readManifest(file),
        };
      }),
    );

    return manifests.flatMap(({ name, from, directory, manifest }) => {
      if (manifest === undefined) {
        return [];
      }

      const ownName = get(manifest, "name");

      const importName = from !== root && is(packageNameSchema, ownName)
        ? ownName
        : name;

      installed.push({
        name: importName,
        manifest,
        isDirect: named.has(importName),
        isRequired,
      });

      const next = listManifestDependencies(manifest);

      function locateFrom(names: readonly PackageName[]) {
        return names.map((dependency) => {
          return { name: dependency, from: directory };
        });
      }

      if (isRequired) {
        skippable.push(...locateFrom(next.optional));

        return locateFrom(next.required);
      }

      return locateFrom([...next.required, ...next.optional]);
    });
  }

  async function visit(
    dependencies: readonly Dependency[],
    isRequired: boolean,
  ): Promise<void> {
    let level = dependencies;

    while (level.length > 0) {
      level = await visitLevel(level, isRequired);
    }
  }

  function locateOwn(names: readonly PackageName[]) {
    return names.map((name) => {
      return { name, from: root };
    });
  }

  await visit(locateOwn([...required, ...developed]), true);

  await visit([...locateOwn(optional), ...skippable], false);

  return installed;
}
