import { findPackageJSON } from "node:module";
import { pathToFileURL } from "node:url";

import { readOwnPackage } from "#metalbrain/config";
import type { MetalbrainPackage } from "#metalbrain/profile";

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

  return {
    ...(await readOwnPackage()),
    root: new URL(".", pathToFileURL(manifest)),
  };
}
