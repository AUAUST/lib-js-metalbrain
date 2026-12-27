import { basename } from "node:path";
import { isDeepStrictEqual } from "node:util";

import { isFunction } from "@auaust/toolkit";
import { partition } from "@auaust/toolkit/array";
import {
  entries as listEntries,
  mapKeys,
  values,
} from "@auaust/toolkit/object";

import { builtInInstructions } from "#metalbrain/instructions/builtins";
import { instructionDirectories } from "#metalbrain/instructions/constants";
import {
  listDefinedTexts,
  type InstructionDefinition,
} from "#metalbrain/instructions/form";
import { findTextFile } from "#metalbrain/instructions/operations/findTextFile.ts";
import { listTextFiles } from "#metalbrain/instructions/operations/listTextFiles.ts";
import { readDefinedText } from "#metalbrain/instructions/operations/readDefinedText.ts";
import { readMarkdownText } from "#metalbrain/instructions/operations/readMarkdownText.ts";
import { refuseFileClashes } from "#metalbrain/instructions/operations/refuseFileClashes.ts";
import { createPathResolver } from "#metalbrain/instructions/utils/createPathResolver.ts";
import { formatTextReference } from "#metalbrain/instructions/utils/formatTextReference.ts";
import { getInstructionPath } from "#metalbrain/instructions/utils/getInstructionPath.ts";
import { leaveOutUnresolvedInstructions } from "#metalbrain/instructions/utils/leaveOutUnresolvedInstructions.ts";
import { listKnownDocuments } from "#metalbrain/instructions/utils/listKnownDocuments.ts";
import { readPackageName } from "#metalbrain/instructions/utils/readPackageName.ts";
import type { MetalbrainFacts } from "#metalbrain/facts";
import type { InstructionEntry } from "#metalbrain/instructions/ports";
import type {
  ContributedInstruction,
  InstructionReadings,
  InstructionRegistry,
  PublishedDocument,
  RegisteredInstruction,
} from "#metalbrain/instructions/types";
import type { File } from "#types";

interface ShippedFile {
  readonly origin: string;
  readonly file: File;
  readonly specifier: string;
}

function locate(origin: URL, body: string): string {
  return `${origin.href} ${body}`;
}

async function listShipped(origins: readonly URL[]) {
  const shipped = new Map<string, ShippedFile>();

  const unique = [...new Map(origins.map((url) => [url.href, url])).values()];

  for (const origin of unique) {
    for (const directory of values(instructionDirectories)) {
      const files = await listTextFiles(origin, directory);

      for (const found of files) {
        shipped.set(
          locate(origin, `${directory}/${basename(found.file, ".md")}`),
          { ...found, origin: origin.href },
        );
      }
    }
  }

  return shipped;
}

/**
 * The entry an agent's definition gives, naming the skill of its package whose
 * very body it has, as one written with markers does.
 */
function shareBody(
  entry: InstructionEntry,
  { body }: InstructionDefinition,
  origin: URL,
  contributions: readonly ContributedInstruction[],
): InstructionEntry {
  if (entry.kind !== "agent") {
    return entry;
  }

  const skill = contributions.find((candidate) => {
    return (
      candidate.entry.kind === "skill" &&
      candidate.origin.href === origin.href &&
      isDeepStrictEqual(candidate.definition?.body, body)
    );
  });

  return skill === undefined
    ? entry
    : { ...entry, body: getInstructionPath(skill.entry) };
}

async function findDefinedText(
  origin: URL,
  { body }: InstructionDefinition,
  path: string,
) {
  const { file, specifier } = await findTextFile(origin, body.text);

  return {
    file,
    specifier: formatTextReference(readPackageName(specifier), `${path}.md`),
  };
}

function settleNames<Entry extends InstructionEntry>(
  entry: Entry,
  resolvePath: (path: string) => string,
): Entry {
  function rename(readings: InstructionReadings | undefined) {
    return readings && mapKeys(readings, resolvePath);
  }

  return {
    ...entry,
    readings: rename(entry.readings),
    ...(entry.kind === "rule" && { readers: rename(entry.readers) }),
  };
}

function settlePaths(
  entry: InstructionEntry,
  facts: MetalbrainFacts,
): RegisteredInstruction["entry"] {
  if (entry.kind !== "rule") {
    return entry;
  }

  const { paths: declared, ...rule } = entry;

  const paths = isFunction(declared) ? declared(facts) : declared;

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
 * each resolved to its Markdown body and evaluated against the facts, an agent
 * sharing an inactive skill's body being inactive too. An inactive contribution
 * without a body is left out. Rules join the `readings` of their `readers`,
 * inactive ones included. `readings` and `readers` name entries by their current
 * names, whichever they were written with. A definition naming what the project
 * does not know is left out, as if its package did not contribute it.
 *
 * @throws {Error} Two applied entries of a kind share a name or a former one,
 * an entry's package ships no body for it, an agent sharing a body declares
 * `readings`, or a package ships a body no entry registers, or two documents
 * would install as one file.
 */
export async function createInstructionRegistry({
  facts,
  contributions: contributed,
  documents: published = [],
}: {
  /**
   * Values the entries' conditions are evaluated against.
   */
  facts: MetalbrainFacts;
  /**
   * Entries extensions register, each with the package shipping its body.
   */
  contributions: readonly ContributedInstruction[];
  /**
   * Documents packages publish, which definitions may name.
   */
  documents?: readonly PublishedDocument[];
}): Promise<InstructionRegistry> {
  const { root } = facts.fragments.metalbrain;

  const documents = listKnownDocuments(published, root);

  const { contributions, partial } = leaveOutUnresolvedInstructions(
    contributed,
    { declared: facts.fragments.declared, published: documents },
  );

  const registered: readonly {
    readonly entry: InstructionEntry;
    readonly definition?: InstructionDefinition | undefined;
    readonly origin: URL;
    readonly contributed: boolean;
    readonly applied: boolean;
  }[] = [
    ...builtInInstructions.map((entry) => {
      return {
        entry,
        origin: root,
        contributed: false,
        applied: true,
      };
    }),
    ...contributions.map(
      ({ entry, definition, origin, active = true, standing = false }) => {
        return {
          entry: definition === undefined
            ? entry
            : shareBody(entry, definition, origin, contributions),
          definition,
          origin,
          contributed: !standing,
          applied: active,
        };
      },
    ),
  ];

  const resolvePath = createPathResolver(
    registered.map(({ entry, applied }) => {
      return { entry, active: applied };
    }),
  );

  const shipped = await listShipped([
    ...facts.fragments.origins,
    ...registered.map(({ origin }) => origin),
  ]);

  const checkedOrigins = new Set(
    [
      ...facts.fragments.origins,
      ...registered.flatMap(({ origin, applied }) => {
        return applied ? [origin] : [];
      }),
    ].map(({ href }) => href),
  );

  const inactiveSkills = new Set(
    registered
      .filter(({ entry, applied }) => {
        return (
          entry.kind === "skill" && !(applied && (entry.when?.(facts) ?? true))
        );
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
    contributed,
    applied,
  }: (typeof registered)[number]) {
    const { kind, name } = entry;

    const body = getInstructionPath(entry);
    const location = locate(origin, body);

    const found = definition === undefined
      ? shipped.get(location)
      : await findDefinedText(origin, definition, body);

    if (applied) {
      const first = names.get(`${kind} ${name}`);

      if (first !== undefined) {
        throw new Error(
          `Agent ${kind} "${name}" is registered twice: by ${first} and ${origin.href}`,
        );
      }

      names.set(`${kind} ${name}`, origin.href);

      if (
        kind === "agent" &&
        entry.body !== undefined &&
        entry.readings !== undefined
      ) {
        throw new Error(
          `Agent "${name}" takes the readings of the entry whose body it shares and declares none`,
        );
      }
    }

    if (found === undefined) {
      if (!applied) {
        return;
      }

      throw new Error(
        `Agent ${kind} "${name}" has no text ${body}.md exported by ${origin.href}`,
      );
    }

    for (const text of definition === undefined
      ? [body]
      : listDefinedTexts(definition.body)) {
      registeredBodies.add(locate(origin, text));
    }

    const settled = settlePaths(settleNames(entry, resolvePath), facts);

    const isUnmatched = (
      definition !== undefined &&
      settled.kind === "rule" &&
      settled.paths?.length === 0
    );

    const read = definition === undefined
      ? readMarkdownText(entry, found.file, origin)
      : readDefinedText(entry, definition, {
          ...found,
          published: documents,
        });

    return {
      ...read,
      entry: settled,
      source: found.file,
      reference: found.specifier,
      origin,
      active: (
        applied &&
        !isUnmatched &&
        !inactiveSkills.has(location) &&
        (entry.when?.(facts) ?? true)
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
        !facts.fragments.unchecked.has(origin) &&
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
        ...entry.readings,
        ...(entry.kind === "agent" && entry.body !== undefined
          ? {}
          : documentReadings),
      },
    };
  });

  await refuseFileClashes(instructions);

  return instructions;
}
