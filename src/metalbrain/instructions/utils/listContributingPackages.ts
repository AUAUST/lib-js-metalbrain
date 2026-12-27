import { filterMap } from "@auaust/toolkit/array";

import { shipsOthersFlag } from "#metalbrain/instructions/constants";
import type { ContributingPackage } from "#metalbrain/facts";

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
  return filterMap(
    extensions,
    ({ name, package: declarer, root, flags = [], isPartial = false }) => {
      return root === undefined
        ? undefined
        : {
            root,
            name: declarer?.name ?? name,
            extensions: { [name]: true },
            shipsOthers: flags.includes(shipsOthersFlag),
            isPartial,
          };
    },
  );
}
