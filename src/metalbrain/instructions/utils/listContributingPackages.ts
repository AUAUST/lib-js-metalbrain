import { filterMap } from "@auaust/toolkit/array";

import { shipsOthersFlag } from "#metalbrain/instructions/constants";
import type { ContributingPackage } from "#metalbrain/facts";

/**
 * The packages of the `extensions` declaring a root, each with what it states
 * of the texts it ships.
 */
export function listContributingPackages(
  extensions: readonly {
    readonly root?: URL;
    readonly flags?: readonly string[];
    readonly isPartial?: boolean;
  }[],
): readonly ContributingPackage[] {
  return filterMap(extensions, ({ root, flags = [], isPartial = false }) => {
    return root === undefined
      ? undefined
      : {
          root,
          shipsOthers: flags.includes(shipsOthersFlag),
          isPartial,
        };
  });
}
