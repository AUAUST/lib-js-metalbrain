import {
  collectExtensions,
  ExtensionsError,
  loadListedPackage,
  readListedExtensions,
  type Contribution,
  type EntryShape,
  type ListedOption,
  type Registry,
  type StatedChoice,
} from "@auaust/nexus/extensions";
import { isArray, isPlainObject } from "@auaust/toolkit";
import { omit } from "@auaust/toolkit/object";

import { findInstalledPackage, type ExportLocator } from "#foundation/data";
import { leaveOutUnknownEntries } from "#metalbrain/instructions/utils/leaveOutUnknownEntries.ts";
import type {
  ContributionFinding,
  Contributor,
} from "#metalbrain/instructions/types";
import type { Directory } from "#types";

const unreadVersions: ReadonlySet<string> = new Set([
  "format",
  "newer",
  "dropped",
]);

function listEntries(
  contribution: Contribution<EntryShape> | undefined,
): readonly EntryShape[] {
  if (contribution === undefined) {
    return [];
  }

  return isArray(contribution) ? contribution : contribution.entries;
}

/**
 * What the config takes of a package, without the instructions it names among
 * those `leftOut`; a bare name one of the `kept` also has stays theirs.
 */
function dropChoices(
  stated: StatedChoice,
  {
    leftOut,
    kept,
  }: {
    readonly leftOut: readonly EntryShape[];
    readonly kept: readonly EntryShape[];
  },
): StatedChoice {
  const { choice } = stated;

  if (!isPlainObject(choice)) {
    return stated;
  }

  const chosen = choice["agents.instructions"];

  if (!isPlainObject(chosen)) {
    return stated;
  }

  function listNames({ name, formerNames }: EntryShape) {
    return [name ?? [], formerNames ?? []].flat();
  }

  const keptNames = new Set(kept.flatMap(listNames));

  const dropped = leftOut.flatMap((entry) => {
    return listNames(entry).flatMap((name) => {
      return [
        ...(keptNames.has(name) ? [] : [name]),
        ...("kind" in entry ? [`${String(entry.kind)}/${name}`] : []),
      ];
    });
  });

  return {
    ...stated,
    choice: {
      ...choice,
      "agents.instructions": omit(chosen, ...dropped),
    },
  };
}

/**
 * The `builtins` and the packages `listed` in the config `source` of the project
 * at `root`, with what it takes of each. A package whose instructions are written
 * in a version this metalbrain does not read is left out, a finding naming the
 * one to update, and an entry holding a kind it does not know alone.
 *
 * @throws {Error} A listed package is missing, states no instructions or an
 * invalid one, or a choice is unknown.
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
): Promise<
  Omit<Registry<Contributor<Rule>>, "findings"> & {
    readonly findings: readonly ContributionFinding[];
  }
> {
  const { extensions: names, choices } = readListedExtensions<never>(listed, {
    source,
    builtins,
  });

  const read = await Promise.all(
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

      const { contributes } = listedPackage;
      const written = contributes["agents.instructions"];

      const { contribution, leftOut, findings } = written === undefined
        ? {
            contribution: undefined,
            leftOut: [],
            findings: [],
          }
        : leaveOutUnknownEntries(written, name);

      return {
        extension: {
          ...listedPackage,
          root: new URL(listedPackage.root),
          isPartial: leftOut.length > 0,
          contributes: contribution === undefined
            ? contributes
            : { ...contributes, "agents.instructions": contribution },
        },
        leftOut,
        kept: listEntries(contribution),
        findings,
      };
    }),
  );

  const packages = read.map(({ extension }) => extension);
  const unknown = read.flatMap(({ findings }) => findings);

  const settledChoices = new Map(
    [...choices].map(([name, stated]) => {
      const listedPackage = read.find(({ extension }) => {
        return extension.name === name;
      });

      return [
        name,
        listedPackage === undefined
          ? stated
          : dropChoices(stated, listedPackage),
      ];
    }),
  );

  function collect(leftOut: ReadonlySet<string>) {
    return collectExtensions<Contributor<Rule>>(
      [...builtins, ...packages.filter(({ name }) => !leftOut.has(name))],
      {
        choices: new Map(
          [...settledChoices].filter(([name]) => {
            return !leftOut.has(name);
          }),
        ),
        isActive: ({ when = true }) => when,
      },
    );
  }

  try {
    const registry = collect(new Set());

    return { ...registry, findings: [...unknown, ...registry.findings] };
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

    return {
      ...registry,
      findings: [...unknown, ...unread, ...registry.findings],
    };
  }
}
