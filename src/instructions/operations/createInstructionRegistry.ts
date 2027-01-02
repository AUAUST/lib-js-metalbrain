import { basename } from "node:path";
import { isDeepStrictEqual } from "node:util";

import { partition } from "@auaust/toolkit/array";
import {
  entries as listEntries,
  mapKeys,
  values,
} from "@auaust/toolkit/object";

import {
  getBuiltInOrigin,
  listBuiltInInstructions,
} from "#instructions/builtins";
import {
  instructionDirectories,
  metalbrainPackage,
} from "#instructions/constants";
import {
  listDefinedTexts,
  type InstructionDefinition,
} from "#instructions/form";
import { listTextFiles } from "#instructions/operations/listTextFiles.ts";
import { readDefinedText } from "#instructions/operations/readDefinedText.ts";
import { refuseFileClashes } from "#instructions/operations/refuseFileClashes.ts";
import { createDefinedEntry } from "#instructions/utils/createDefinedEntry.ts";
import { createPathResolver } from "#instructions/utils/createPathResolver.ts";
import { getInstructionPath } from "#instructions/utils/getInstructionPath.ts";
import { leaveOutUnresolvedInstructions } from "#instructions/utils/leaveOutUnresolvedInstructions.ts";
import { listDistinctOrigins } from "#instructions/utils/listDistinctOrigins.ts";
import { listKnownDocuments } from "#instructions/utils/listKnownDocuments.ts";
import type { InstructionEntry } from "#instructions/ports";
import type {
  ContributedInstruction,
  InstructionReadings,
  InstructionRegistry,
  PublishedDocument,
  RegisteredInstruction,
} from "#instructions/types";
import type { MetalbrainProfile } from "#project/profile";
import type { File } from "#types";

interface ShippedFile {
  readonly origin: string;
  readonly file: File;
  readonly specifier: string;
}

interface DeclaredInstruction {
  readonly entry: InstructionEntry;
  readonly definition: InstructionDefinition;
  readonly origin: URL;
  readonly package: string | undefined;
  readonly contributed: boolean;
  readonly applied: boolean;
}

function locate(origin: URL, body: string): string {
  return `${origin.href} ${body}`;
}

async function listShipped(
  origins: readonly URL[],
  owners: ReadonlyMap<string, string | undefined>,
) {
  const shipped = new Map<string, ShippedFile>();

  for (const origin of listDistinctOrigins(origins)) {
    for (const directory of values(instructionDirectories)) {
      const files = await listTextFiles(origin, directory, {
        owner: owners.get(origin.href),
      });

      for (const found of files) {
        shipped.set(
          locate(origin, `${directory}/${basename(found.specifier, ".md")}`),
          { ...found, origin: origin.href },
        );
      }
    }
  }

  return shipped;
}

/**
 * The entry an agent's definition gives, naming the skill of its package
 * whose very body it has.
 */
function shareBody(
  entry: InstructionEntry,
  definition: InstructionDefinition,
  origin: URL,
  candidates: readonly DeclaredInstruction[],
): InstructionEntry {
  if (entry.kind !== "agent") {
    return entry;
  }

  const skill = candidates.find((candidate) => {
    return (
      candidate.entry.kind === "skill" &&
      candidate.origin.href === origin.href &&
      isDeepStrictEqual(candidate.definition.body, definition.body)
    );
  });

  return skill === undefined
    ? entry
    : { ...entry, body: getInstructionPath(skill.entry) };
}

function settleNames<Entry extends InstructionEntry>(
  entry: Entry,
  resolvePath: (path: string) => string,
): Entry {
  return entry.kind === "rule" && entry.readers !== undefined
    ? { ...entry, readers: mapKeys(entry.readers, resolvePath) }
    : entry;
}

function settlePaths(
  entry: InstructionEntry,
  profile: MetalbrainProfile,
): RegisteredInstruction["entry"] {
  if (entry.kind !== "rule") {
    return entry;
  }

  const { paths: declared, ...rule } = entry;

  const paths = declared?.(profile);

  return paths === undefined ? rule : { ...rule, paths };
}

function collectRuleReadings(
  registered: readonly Omit<RegisteredInstruction, "readings">[],
): ReadonlyMap<string, InstructionReadings> {
  const readings = new Map<string, InstructionReadings>();

  const [active, inactive] = partition(registered, (rule) => rule.active);

  for (const { entry } of [...inactive, ...active]) {
    if (entry.kind !== "rule") {
      continue;
    }

    for (const [reader, need] of listEntries(entry.readers ?? {})) {
      readings.set(reader, {
        ...readings.get(reader),
        [getInstructionPath(entry)]: need,
      });
    }
  }

  return readings;
}

/**
 * The instruction registry: the built-in entries, then the contributed ones,
 * each resolved to its Markdown body and evaluated against the profile, an agent
 * sharing an inactive skill's body being inactive too. An inactive contribution
 * without a body is left out. Rules join the `readings` of their `readers`,
 * inactive ones included. `readers` name entries by their current names, whichever
 * they were written with. A definition naming what the project does not know is
 * left out, as if its package did not contribute it.
 *
 * @throws {Error} Two applied entries of a kind share a name or a former one,
 * an entry's package ships no body for it, or a package ships a body no entry
 * registers, or two documents would install as one file.
 */
export async function createInstructionRegistry({
  profile,
  contributions: contributed,
  documents: published = [],
}: {
  /**
   * Values the entries' conditions are evaluated against.
   */
  profile: MetalbrainProfile;
  /**
   * Entries extensions register, each with the package shipping its body.
   */
  contributions: readonly ContributedInstruction[];
  /**
   * Documents packages publish, which definitions may name.
   */
  documents?: readonly PublishedDocument[];
}): Promise<InstructionRegistry> {
  const { root } = profile.fragments.metalbrain;

  const documents = listKnownDocuments(published, root);

  const builtInOrigin = getBuiltInOrigin(root);

  const {
    contributions,
    partial,
  } = leaveOutUnresolvedInstructions(contributed, {
    declared: profile.fragments.declared,
    facts: profile.facts,
    published: documents,
  });

  const declared: readonly DeclaredInstruction[] = [
    ...listBuiltInInstructions().map((instruction) => {
      return {
        entry: createDefinedEntry(instruction),
        definition: instruction,
        origin: builtInOrigin,
        package: metalbrainPackage,
        contributed: false,
        applied: true,
      };
    }),
    ...contributions.map(
      ({
        entry,
        definition,
        origin,
        package: owner,
        active = true,
        standing = false,
      }) => {
        return {
          entry,
          definition,
          origin,
          package: owner,
          contributed: !standing,
          applied: active,
        };
      },
    ),
  ];

  const registered = declared.map((instruction) => {
    const { entry, definition, origin } = instruction;

    return {
      ...instruction,
      entry: shareBody(entry, definition, origin, declared),
    };
  });

  const resolvePath = createPathResolver(
    registered.map(({ entry, applied }) => {
      return { entry, active: applied };
    }),
  );

  const shipped = await listShipped(
    [...profile.fragments.origins, ...registered.map(({ origin }) => origin)],
    new Map(
      registered.map(({ origin, package: owner }) => [origin.href, owner]),
    ),
  );

  const checkedOrigins = new Set(
    [
      ...profile.fragments.origins,
      ...registered.flatMap(({ origin, applied }) => {
        return applied ? [origin] : [];
      }),
    ].map(({ href }) => href),
  );

  const inactiveSkills = new Set(
    registered
      .filter(({ entry, applied }) => {
        return entry.kind === "skill" && !applied;
      })
      .map(({ entry, origin }) => locate(origin, getInstructionPath(entry))),
  );

  const registeredBodies = new Set(
    documents.flatMap(({ origin, document }) => {
      return listDefinedTexts(document).map((text) => locate(origin, text));
    }),
  );

  const names = new Map<string, string>();

  async function register({
    entry,
    definition,
    origin,
    package: shippedBy,
    contributed,
    applied,
  }: (typeof registered)[number]) {
    const { kind, name } = entry;

    const location = locate(origin, getInstructionPath(entry));

    const read = await readDefinedText(entry, definition, {
      origin,
      shippedBy,
      published: documents,
    });

    if (applied) {
      const first = names.get(`${kind} ${name}`);

      if (first !== undefined) {
        throw new Error(
          `Agent ${kind} "${name}" is registered twice: by ${first} and ${origin.href}`,
        );
      }

      names.set(`${kind} ${name}`, origin.href);
    }

    if (read === undefined) {
      if (!applied) {
        return;
      }

      throw new Error(
        `Agent ${kind} "${name}" has no text ${definition.body.text}.md exported by ${origin.href}`,
      );
    }

    const { texts, ...instruction } = read;

    for (const text of texts) {
      registeredBodies.add(locate(origin, text));
    }

    return {
      ...instruction,
      entry: settlePaths(settleNames(entry, resolvePath), profile),
      origin,
      active: (
        applied &&
        !inactiveSkills.has(location) &&
        (entry.kind !== "rule" || (entry.when?.(profile) ?? true))
      ),
      contributed,
    };
  }

  const registry: NonNullable<Awaited<ReturnType<typeof register>>>[] = [];

  for (const instruction of registered) {
    const settled = await register(instruction);

    if (settled !== undefined) {
      registry.push(settled);
    }
  }

  const unregistered = [...shipped]
    .filter(([location, { origin }]) => {
      return (
        checkedOrigins.has(origin) &&
        !profile.fragments.unchecked.has(origin) &&
        !partial.has(origin) &&
        !registeredBodies.has(location)
      );
    })
    .map(([, { specifier }]) => specifier);

  if (unregistered.length > 0) {
    throw new Error(
      `No instruction entry registers ${unregistered.join(", ")}`,
    );
  }

  const ruleReadings = collectRuleReadings(registry);

  const instructions = registry.map(({ documentReadings, ...instruction }) => {
    const { entry } = instruction;

    return {
      ...instruction,
      readings: {
        ...ruleReadings.get(getInstructionPath(entry)),
        ...(entry.kind === "agent" && entry.body !== undefined
          ? {}
          : documentReadings),
      },
    };
  });

  await refuseFileClashes(instructions);

  return instructions;
}
