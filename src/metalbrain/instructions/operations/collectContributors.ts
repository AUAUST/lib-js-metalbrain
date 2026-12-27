import {
  collectExtensions,
  ExtensionsError,
  loadListedPackage,
  readListedExtensions,
  type ListedOption,
  type Registry,
} from "@auaust/nexus/extensions";

import { findInstalledPackage, type ExportLocator } from "#foundation/data";
import type { Contributor } from "#metalbrain/instructions/types";
import type { Directory } from "#types";

const unreadVersions: ReadonlySet<string> = new Set([
  "format",
  "newer",
  "dropped",
]);

/**
 * The `builtins` and the packages `listed` in the config `source` of the project
 * at `root`, holding what the config takes of each. A package whose instructions
 * are written in a version this metalbrain does not read is left out, a finding
 * naming the one to update.
 *
 * @throws {Error} A listed package is missing, states no instructions or an
 * invalid one, or a choice names what does not exist.
 */
export async function collectContributors<
  Rule extends { readonly name: string },
>(
  builtins: readonly Contributor<Rule>[],
  {
    root,
    source,
    listed,
    locateExport,
  }: {
    readonly root: Directory;
    readonly source: string;
    readonly listed: ListedOption<never> | readonly ListedOption<never>[];
    readonly locateExport: ExportLocator | undefined;
  },
): Promise<Registry<Contributor<Rule>>> {
  const { extensions: names, choices } = readListedExtensions<never>(listed, {
    source,
    builtins,
  });

  const packages = await Promise.all(
    names.map(async (name) => {
      const listedPackage = await loadListedPackage(name, {
        find: (installed) => {
          return findInstalledPackage(installed, {
            root,
            source,
            locateExport,
          });
        },
        source,
        extensions: builtins,
        statement: choices.get(name)?.statement,
      });

      return { ...listedPackage, root: new URL(listedPackage.root) };
    }),
  );

  function collect(leftOut: ReadonlySet<string>) {
    return collectExtensions<Contributor<Rule>>(
      [...builtins, ...packages.filter(({ name }) => !leftOut.has(name))],
      {
        choices: new Map([...choices].filter(([name]) => !leftOut.has(name))),
        isActive: ({ when = true }) => when,
      },
    );
  }

  try {
    return collect(new Set());
  } catch (error) {
    if (!(error instanceof ExtensionsError)) {
      throw error;
    }

    const unread = error.findings.filter(({ kind, source: name }) => {
      return (
        unreadVersions.has(kind) &&
        packages.some((listedPackage) => listedPackage.name === name)
      );
    });

    if (unread.length === 0) {
      throw error;
    }

    const registry = collect(new Set(unread.map((finding) => finding.source)));

    return { ...registry, findings: [...unread, ...registry.findings] };
  }
}
