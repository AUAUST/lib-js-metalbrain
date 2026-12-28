import {
  unknown as anything,
  array,
  minLength,
  optional,
  pipe,
  string,
} from "valibot";

import { closedObjectSchema } from "@auaust/nexus/options";
import { entries, fromEntries } from "@auaust/toolkit/object";

import { validate } from "#foundation/validation";
import { metalbrainPackage } from "#metalbrain/instructions/constants";
import { getPackageName } from "#metalbrain/instructions/utils/getPackageName.ts";
import type {
  ContributionFinding,
  UnreadContribution,
} from "#metalbrain/instructions/types";
import type {
  FactDeclaration,
  FactValue,
  PackageFacts,
} from "#metalbrain/profile";

const missing = "Expected a value, as the fact has a default";

function getValueSchema({ holds, isOptional = false }: FactDeclaration) {
  const least = isOptional ? 0 : 1;

  return holds === "text"
    ? pipe(string(), minLength(least, missing))
    : pipe(array(string()), minLength(least, missing));
}

type Declared = PackageFacts extends ReadonlyMap<string, infer Facts>
  ? Facts
  : never;

/**
 * The facts of one package holding their `values`, stated under any name a fact
 * has or had, its current one first.
 */
function settleValues(
  known: Declared,
  values: Readonly<Record<string, FactValue>>,
): Declared {
  const settled = new Map<FactDeclaration, FactValue>();

  for (const [name, declaration] of known) {
    const value = values[name];

    if (value !== undefined && !settled.has(declaration)) {
      settled.set(declaration, value);
    }
  }

  return new Map(
    [...known].map(([name, declaration]) => {
      const value = settled.get(declaration) ?? declaration.value;

      return [name, { ...declaration, ...(value !== undefined && { value }) }];
    }),
  );
}

/**
 * The facts `declared`, each holding what the project states of it before its
 * default. One stated of what was left out `unread` only warns.
 *
 * @throws {Error} One is stated which its package does not declare, or with a
 * value of another kind, or its package is not among `extensions`.
 */
export function resolveFacts(
  stated: Readonly<Record<string, Readonly<Record<string, FactValue>>>>,
  {
    source,
    declared,
    extensions,
    unread,
  }: {
    /**
     * The config stating them.
     */
    readonly source: string;
    readonly declared: PackageFacts;
    readonly extensions: readonly Parameters<typeof getPackageName>[0][];
    readonly unread: readonly UnreadContribution[];
  },
): {
  readonly facts: PackageFacts;
  readonly findings: readonly ContributionFinding[];
} {
  const facts = new Map(declared);
  const findings: ContributionFinding[] = [];

  const listed = new Set([
    metalbrainPackage,
    ...extensions.map(getPackageName),
  ]);

  function warn(owner: string, name: string) {
    findings.push({
      key: `unread-fact ${owner} ${name}`,
      source,
      severity: "warning",
      message: `\`facts\` states "${name}" of ${owner}, left out as metalbrain does not read what declares it.`,
    });
  }

  for (const [owner, values] of entries(stated)) {
    const left = unread.find(({ package: name }) => name === owner);

    if (left !== undefined && left.paths === undefined) {
      for (const name of Object.keys(values)) {
        warn(owner, name);
      }

      continue;
    }

    if (!listed.has(owner)) {
      throw new Error(
        `${source}: \`facts\` states facts of ${owner}, which is not listed: add it to \`extensions\``,
      );
    }

    const known = declared.get(owner) ?? new Map<string, never>();
    const unreadNames = left?.facts ?? [];

    const checked = validate(
      closedObjectSchema(
        fromEntries([
          ...unreadNames.map((name) => {
            return [name, optional(anything())] as const;
          }),
          ...[...known].map(([name, declaration]) => {
            return [name, optional(getValueSchema(declaration))] as const;
          }),
        ]),
      ),
      values,
      `${source}: \`facts\` of ${owner}`,
    );

    for (const name of unreadNames) {
      if (name in checked && !known.has(name)) {
        warn(owner, name);
      }
    }

    facts.set(owner, settleValues(known, values));
  }

  return { facts, findings };
}
