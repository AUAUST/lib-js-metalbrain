import {
  collectExtensions,
  isModuleEntry,
  loadListedPackage,
  readListedExtensions,
  type Contribution,
  type EntryShape,
  type Finding,
  type ListedOption,
  type ListedPackage,
  type Registry,
} from "@auaust/nexus/extensions";
import { isArray, isPlainObject } from "@auaust/toolkit";
import { filterMap, partition } from "@auaust/toolkit/array";

import { findInstalledPackage, type ExportLocator } from "#foundation/data";
import { loadLazy } from "#foundation/modules";
import { rulesPackageSource } from "#instructions/slots/constants";
import { listEntryNames } from "#instructions/utils/listEntryNames.ts";
import { listGeneratorNames } from "#instructions/utils/listGeneratorNames.ts";
import { listUnreadPaths } from "#instructions/utils/listUnreadPaths.ts";
import type {
  ContributionFinding,
  Contributor,
  UnreadContribution,
} from "#instructions/types";
import type { Directory } from "#types";

/**
 * The refusals of one entry, any other being of a whole contribution.
 */
const entryRefusals: ReadonlySet<string> = new Set([
  "unreadable",
  "misupgraded",
  "stopped",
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
 * A built-in contributor, the rules slot opened to the module packages state
 * when it owns that slot.
 */
function openRules(builtin: Contributor) {
  if (builtin.owns === undefined) {
    return builtin;
  }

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

function formatEntry({ kind, name }: EntryShape & { kind?: unknown }): string {
  return `${String(kind)}/${String(name)}`;
}

// @debt nexus tells a refused entry by its position in a message alone, so those left out are found by the names of the ones read
// @debt an entry left out whose form no longer states its name as `name` leaves what it installed unknown, so sync removes it
/**
 * The entries `written` by the package `name`, apart those `registry` read and
 * those it left out unread.
 */
function splitEntries(
  written: Contribution<EntryShape> | undefined,
  registry: Registry<Contributor>,
  name: string,
) {
  const read = new Set(
    [
      ...registry.registered("agents.instructions"),
      ...registry.leftOut("agents.instructions"),
    ]
      .filter(({ extension }) => extension.name === name)
      .map(({ entry }) => formatEntry(entry)),
  );

  const [kept, leftOut] = partition(
    listEntries(written).filter((entry) => isPlainObject(entry)),
    (entry) => read.has(formatEntry(entry)),
  );

  return { kept, leftOut };
}

/**
 * What the `packages` contribute that `registry` goes on without, by package.
 */
function listUnread(
  packages: readonly Pick<ListedPackage, "contributes" | "name">[],
  registry: Registry<Contributor>,
): readonly UnreadContribution[] {
  const refusals = registry.findings.filter(({ severity }) => {
    return severity === "refusal";
  });

  function listRefused(name: string, slot: string): readonly Finding[] {
    return refusals.filter((refusal) => {
      return (
        refusal.source === name && "place" in refusal && refusal.place === slot
      );
    });
  }

  return filterMap(packages, ({ name, contributes }) => {
    const instructions = listRefused(name, "agents.instructions");
    const rules = listRefused(name, "agents.rules");

    if (instructions.length === 0 && rules.length === 0) {
      return;
    }

    const isWhole = instructions.some(({ kind }) => !entryRefusals.has(kind));

    const {
      kept,
      leftOut,
    } = splitEntries(contributes["agents.instructions"], registry, name);

    return {
      package: name,
      ...(!isWhole && {
        paths: listUnreadPaths(leftOut, kept),
        facts: leftOut.flatMap((entry) => {
          return "kind" in entry && entry.kind === "fact"
            ? listEntryNames(entry)
            : [];
        }),
      }),
      ...(rules.length > 0 && {
        generators: listGeneratorNames(contributes["agents.rules"]),
      }),
    };
  });
}

/**
 * The `builtins` and the packages `listed` in the config `source` of the project
 * at `root`. What a package contributes in a version not read is left out, told
 * in `findings` and `unread`; one whose instructions all are is no extension.
 * Nothing the `project` states is left out so.
 *
 * @throws {Error} A listed package is missing or contributes nothing valid, an
 * entry of the project is refused, or a choice is unknown.
 */
export async function collectContributors(
  builtins: readonly Contributor[],
  {
    root,
    source,
    listed,
    project,
    locateExport,
  }: {
    readonly root: Directory;
    readonly source: string;
    readonly listed: ListedOption<never> | readonly ListedOption<never>[];
    /**
     * The project itself, once it states instructions of its own.
     */
    readonly project?: Contributor | undefined;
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
        extensions: openings,
        statement: choices.get(name)?.statement,
      });

      return {
        ...listedPackage,
        root: new URL(listedPackage.root),
        contributes: await loadRules(listedPackage),
      };
    }),
  );

  const packageNames = new Set<string>(packages.map(({ name }) => name));

  const own = project === undefined ? [] : [project];

  const contributors = [...builtins, ...packages, ...own];

  const registry = collectExtensions<Contributor>(contributors, {
    choices,
    isActive: ({ when = true }) => when,
    leavesOutRefused({ source: name, kind, update, owner }) {
      return (
        packageNames.has(name) && (update === owner.name || kind === "dropped")
      );
    },
  });

  const unread = listUnread(packages, registry);

  const unreadPaths = new Map(
    unread.map(({ package: name, paths }) => [name, paths]),
  );

  return {
    ...registry,
    extensions: filterMap(registry.extensions, (extension) => {
      if (!unreadPaths.has(extension.name)) {
        return extension;
      }

      const paths = unreadPaths.get(extension.name);

      return paths === undefined
        ? undefined
        : { ...extension, isPartial: paths.length > 0 };
    }),
    unread,
  };
}
