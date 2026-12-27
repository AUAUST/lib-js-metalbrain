import { looseObject, parse, string } from "valibot";

import type { Package } from "@auaust/nexus/options";

import { readShippedJson } from "#metalbrain/hooks";

const manifestSchema = looseObject({
  name: string(),
  version: string(),
});

/**
 * The package holding this module, whatever its name, with its version.
 */
export async function readOwnPackage(): Promise<Required<Package>> {
  const {
    name,
    version,
  } = parse(manifestSchema, await readShippedJson("package.json"));

  return { name, version };
}
