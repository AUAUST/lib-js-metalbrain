import {
  collectExtensions,
  ExtensionsError,
  isModuleEntry,
  loadListedPackage,
  readListedExtensions,
  type Contribution,
  type EntryShape,
  type ListedOption,
  type ListedPackage,
  type Registry,
  type StatedChoice,
} from "@auaust/nexus/extensions";
import { isArray, isPlainObject } from "@auaust/toolkit";
import { filterMap } from "@auaust/toolkit/array";
import { omit } from "@auaust/toolkit/object";

import { findInstalledPackage, type ExportLocator } from "#foundation/data";
import { loadLazy } from "#foundation/modules";
import { rulesPackageSource } from "#metalbrain/instructions/constants";
import { leaveOutUnknownEntries } from "#metalbrain/instructions/utils/leaveOutUnknownEntries.ts";
import { listEntryNames } from "#metalbrain/instructions/utils/listEntryNames.ts";
import { listGeneratorNames } from "#metalbrain/instructions/utils/listGeneratorNames.ts";
import { listUnreadPaths } from "#metalbrain/instructions/utils/listUnreadPaths.ts";
import type {
  ContributionFinding,
  Contributor,
  UnreadContribution,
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
 * What a listed package contributes, the module stating its rule
 * generators loaded.
 */
async function loadRules({
  contributes,
}: ListedPackage): Promise<ListedPackage["contributes"]> {
  const [located] = listEntries(contributes["agents.rules"]);

  if (located === undefined || !isModuleEntry(located)) {
    return contributes;
  }

  const rules = (await loadLazy(located)) ?? null;

  // @debt what the module exports is unknown until its slot reads it, so its type is asserted
  return { ...contributes, "agents.rules": rules as Contribution<EntryShape> };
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

  const keptNames = new Set(kept.flatMap(listEntryNames));

  const dropped = leftOut.flatMap((entry) => {
    return listEntryNames(entry).flatMap((name) => {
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
 * A built-in contributor opening the rules slot to the module packages state.
 */
function openRules(builtin: Contributor) {
  return {
    ...builtin,
    owns: {
      slots: {
        ...builtin.owns?.slots,
        "agents.rules": { packages: rulesPackageSource },
      },
    },
  };
}

function listUnread(
  read: readonly {
    readonly extension: Pick<ListedPackage, "contributes" | "name">;
    readonly leftOut: readonly EntryShape[];
    readonly kept: readonly EntryShape[];
  }[],
  packages: ReadonlySet<string>,
): readonly UnreadContribution[] {
  return filterMap(read, ({ extension, leftOut, kept }) => {
    const { name, contributes } = extension;

    if (packages.has(name)) {
      return {
        package: name,
        generators: listGeneratorNames(contributes["agents.rules"]),
      };
    }

    return leftOut.length === 0
      ? undefined
      : { package: name, paths: listUnreadPaths(leftOut, kept) };
  });
}

/**
 * The `builtins` and the packages `listed` in the config `source` of the project
 * at `root`, with what it takes of each. A package contributing in an unread
 * version is left out, a finding naming the one to update, and an entry holding
 * an unknown kind alone, each told as `unread`.
 *
 * @throws {Error} A listed package is missing, contributes nothing valid, or
 * a choice is unknown.
 */
export async function collectContributors(
  builtins: readonly Contributor[],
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
  Omit<Registry<Contributor>, "findings"> & {
    readonly findings: readonly ContributionFinding[];
    readonly unread: readonly UnreadContribution[];
  }
> {
  const { extensions: names, choices } = readListedExtensions<never>(listed, {
    source,
    builtins,
  });

  const openings = builtins.map(openRules);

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
        extensions: openings,
        statement: choices.get(name)?.statement,
      });

      const contributes = await loadRules(listedPackage);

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
    return collectExtensions<Contributor>(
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

    return {
      ...registry,
      findings: [...unknown, ...registry.findings],
      unread: listUnread(read, new Set()),
    };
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

    const left = new Set(unread.map((finding) => finding.source));

    const registry = collect(left);

    return {
      ...registry,
      findings: [...unknown, ...unread, ...registry.findings],
      unread: listUnread(read, left),
    };
  }
}
