import { findPackageJSON } from "node:module";
import { pathToFileURL } from "node:url";

import { looseObject, parse, string } from "valibot";

import { readShippedJson } from "#metalbrain/hooks";
import type { MetalbrainPackage } from "#metalbrain/facts";

const manifestSchema = looseObject({
  name: string(),
  version: string(),
});

/**
 * The package holding this module, which ships metalbrain's own texts,
 * whatever its name.
 */
export async function readTextPackage(): Promise<
  MetalbrainPackage & { readonly version: string }
> {
  const manifest = findPackageJSON(import.meta.url);

  if (manifest === undefined) {
    throw new Error(`No package.json above ${import.meta.url}`);
  }

  const {
    name,
    version,
  } = parse(manifestSchema, await readShippedJson("package.json"));

  return {
    name,
    version,
    root: new URL(".", pathToFileURL(manifest)),
  };
}
