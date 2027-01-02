import { is } from "valibot";

import { packageNameSchema } from "@auaust/nexus/extensions/schemas";
import { isPlainObject } from "@auaust/toolkit";
import { partition } from "@auaust/toolkit/array";
import { get, keys } from "@auaust/toolkit/object";

import type { PackageName } from "#types";

/**
 * The packages a manifest depends on, each once, those an install may leave out
 * apart, even when it also names them among the others.
 */
export function listManifestDependencies(manifest: unknown): {
  readonly required: readonly PackageName[];
  readonly optional: readonly PackageName[];
} {
  function listNames(field: string): readonly PackageName[] {
    const named = get(manifest, field);

    return isPlainObject(named)
      ? keys(named).filter((name) => is(packageNameSchema, name))
      : [];
  }

  const optional = new Set(listNames("optionalDependencies"));

  const peersMeta = get(manifest, "peerDependenciesMeta");

  const [optionalPeers, peers] = partition(
    listNames("peerDependencies"),
    (name) => get(get(peersMeta, name), "optional") === true,
  );

  const required = new Set(
    [...listNames("dependencies"), ...peers].filter((name) => {
      return !optional.has(name);
    }),
  );

  return {
    required: [...required],
    optional: [
      ...optional,
      ...optionalPeers.filter((name) => {
        return !optional.has(name) && !required.has(name);
      }),
    ],
  };
}
