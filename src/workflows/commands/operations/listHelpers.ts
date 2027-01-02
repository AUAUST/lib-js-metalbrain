import { safeParse } from "valibot";

import { isString } from "@auaust/toolkit";
import { filterMap, toDeduplicatedBy } from "@auaust/toolkit/array";
import { cache } from "@auaust/toolkit/function";
import { get, omit } from "@auaust/toolkit/object";

import { listInstalledDependencies } from "#foundation/data";
import { helpManifestKey, helpStatement } from "#instructions";
import type { ProjectSource } from "#workflows/commands/ports";
import type { Helper } from "#workflows/commands/types";

const versionFormat = /^\d+\.\d+\.\d+(?:[-+][\w.+-]{1,40})?$/u;

function readVersion(manifest: unknown): string | undefined {
  const version = get(manifest, "version");

  return isString(version) && versionFormat.test(version) ? version : undefined;
}

async function findHelpers({
  root,
}: ProjectSource): Promise<readonly Helper[]> {
  const installed = await listInstalledDependencies(root);

  const helpers = filterMap(installed, (dependency) => {
    const {
      success,
      output,
    } = safeParse(helpStatement, get(dependency.manifest, helpManifestKey));

    return success
      ? {
          ...omit(dependency, "manifest"),
          version: readVersion(dependency.manifest),
          helps: output.helps,
        }
      : undefined;
  });

  return toDeduplicatedBy(helpers, ({ name }) => name).toSorted((a, b) => {
    return (
      Number(b.isDirect) - Number(a.isDirect) || a.name.localeCompare(b.name)
    );
  });
}

/**
 * The packages installed for `source`'s project stating when they help, those it
 * depends on directly first, then by name; a statement breaking the contract is
 * left out. Searched once per source.
 */
export const listHelpers = cache(findHelpers);
