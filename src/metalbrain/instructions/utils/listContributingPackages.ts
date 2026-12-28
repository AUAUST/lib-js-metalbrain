import { filterMap } from "@auaust/toolkit/array";

import { shipsOthersFlag } from "#metalbrain/instructions/slots/constants";
import { getPackageName } from "#metalbrain/instructions/utils/getPackageName.ts";
import type { ContributingPackage } from "#metalbrain/profile";

/**
 * The packages of the `extensions` declaring a root, each with what it states of
 * the texts it ships and the active extension it declares.
 */
export function listContributingPackages(
  extensions: readonly {
    readonly name: string;
    readonly package?: { readonly name: string };
    readonly root?: URL;
    readonly flags?: readonly string[];
    readonly isPartial?: boolean;
  }[],
): readonly ContributingPackage[] {
  return filterMap(extensions, (extension) => {
    const { name, root, flags = [], isPartial = false } = extension;

    return root === undefined
      ? undefined
      : {
          root,
          name: getPackageName(extension),
          extensions: { [name]: true },
          shipsOthers: flags.includes(shipsOthersFlag),
          isPartial,
        };
  });
}
