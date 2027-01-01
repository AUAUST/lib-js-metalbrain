import {
  array,
  boolean,
  custom,
  lazy,
  literal,
  looseObject,
  minLength,
  number,
  object,
  optional,
  picklist,
  pipe,
  record,
  string,
  union,
  variant,
  type GenericSchema,
} from "valibot";

import { isFunction, isPlainObject, isString } from "@auaust/toolkit";
import { freeze } from "@auaust/toolkit/object";
import type {
  EntryShape,
  PackageSource,
  SlotDeclaration,
  StandardSchemaV1,
} from "@auaust/nexus/extensions";

import { sitePatternSchema } from "#foundation/validation/constants";
import { readNeeds } from "#instructions/constants";
import type {
  DocumentDefinition,
  DocumentPart,
  DocumentReference,
  FactDefinition,
  FactPart,
  InstructionDefinition,
  InstructionDocument,
} from "#instructions/form";
import type {
  AgentEntry,
  AgentRuleGenerator,
  InstructionEntry,
  InstructionMetadata,
  RuleEntry,
  SectionEntry,
  SiteContribution,
  SkillEntry,
} from "#instructions/ports";
import type {
  FormerInstruction,
  InstructionContribution,
  InstructionKind,
} from "#instructions/types";

/**
 * Key by which a package states it also ships another's texts.
 */
export const shipsOthersFlag = "shipsOthers";

/**
 * Where a listed package states its instructions.
 */
export const agentsPackageSource = freeze({
  path: "agents",
  key: "instructions",
  flags: [shipsOthersFlag],
} as const) satisfies PackageSource;

/**
 * A schema for each field of `Entry`, and no other, but those the registry alone
 * reads: a field left out would be dropped from every contribution.
 */
type EntryFields<Entry extends EntryShape> = Readonly<
  Record<Exclude<keyof Entry, Exclude<keyof EntryShape, "name">>, unknown>
>;

type DefinitionOf<Kind extends InstructionKind> = Extract<
  InstructionDefinition,
  { readonly kind: Kind }
>;

const described = {
  name: string(),
  category: string(),
  default: optional(boolean()),
};

const metadata = {
  ...described,
  when: optional(
    custom<NonNullable<InstructionEntry["when"]>>(
      isFunction,
      "Expected a function",
    ),
  ),
  readings: optional(record(string(), picklist(readNeeds))),
} satisfies EntryFields<InstructionMetadata>;

const ruleReaders = optional(record(string(), picklist(readNeeds)));

const skillInvocation = optional(picklist(["explicit", "implicit"]));

const agentFields = {
  description: string(),
  effort: optional(string()),
  efforts: optional(
    object({
      trivial: optional(string()),
      involved: optional(string()),
      complex: optional(string()),
    }),
  ),
  runtimes: optional(record(string(), looseObject({}))),
  gate: optional(boolean()),
  thoroughness: optional(string()),
  ceiling: optional(number()),
};

const formerEntry: GenericSchema<unknown, InstructionEntry> = variant("kind", [
  object({
    ...metadata,
    kind: literal("section"),
  } satisfies EntryFields<SectionEntry>),
  object({
    ...metadata,
    kind: literal("rule"),
    paths: optional(
      union([
        array(string()),
        custom<Extract<RuleEntry["paths"], (...args: never) => unknown>>(
          isFunction,
          "Expected a function",
        ),
      ]),
    ),
    readers: ruleReaders,
  } satisfies EntryFields<RuleEntry>),
  object({
    ...metadata,
    kind: literal("skill"),
    invocation: skillInvocation,
  } satisfies EntryFields<SkillEntry>),
  object({
    ...metadata,
    ...agentFields,
    kind: literal("agent"),
    body: optional(string()),
  } satisfies EntryFields<AgentEntry>),
]);

/**
 * Shape of each entry whose body is a Markdown text written with markers, the
 * former form of the `agents.instructions` slot.
 */
export const instructionEntry: StandardSchemaV1<
  unknown,
  InstructionEntry
> = formerEntry;

const named = { package: string(), name: string() };

const listJoin = optional(picklist(["and", "or", "lines"]));

const factPart = object({
  ...named,
  kind: literal("fact"),
  args: optional(array(string())),
  join: listJoin,
} satisfies Record<keyof FactPart, unknown>);

const documentReference = object({
  package: string(),
  document: string(),
} satisfies Record<keyof DocumentReference, unknown>);

const documentFields = {
  text: string(),
  slots: optional(
    record(
      string(),
      lazy((): GenericSchema<unknown, DocumentPart> => documentPart),
    ),
  ),
} satisfies Record<keyof InstructionDocument, unknown>;

const instructionDocument: GenericSchema<
  unknown,
  InstructionDocument
> = object(documentFields);

const namedDocument: GenericSchema<
  unknown,
  InstructionDocument | DocumentReference
> = lazy((input) => {
  return isPlainObject(input) && "package" in input
    ? documentReference
    : instructionDocument;
});

const documentPart: GenericSchema<unknown, DocumentPart> = variant("kind", [
  factPart,
  object({ kind: literal("value"), value: string() }),
  object({
    kind: literal("read"),
    documents: array(namedDocument),
    need: picklist(readNeeds),
    join: listJoin,
  }),
  object({ kind: literal("place"), document: namedDocument }),
  object({
    kind: literal("condition"),
    test: variant("kind", [
      object({ ...named, kind: literal("extension") }),
      object({ kind: literal("file"), file: string() }),
      object({ ...documentReference.entries, kind: literal("document") }),
    ]),
  }),
]);

const texts = {
  title: string(),
  description: string(),
  body: instructionDocument,
};

const definition = { ...described, ...texts };

const instructionDefinition: GenericSchema<
  unknown,
  InstructionDefinition
> = variant("kind", [
  object({
    ...definition,
    kind: literal("section"),
  } satisfies EntryFields<DefinitionOf<"section">>),
  object({
    ...definition,
    kind: literal("rule"),
    paths: optional(
      array(
        lazy((input): GenericSchema<unknown, string | FactPart> => {
          return isString(input) ? string() : factPart;
        }),
      ),
    ),
    readers: ruleReaders,
  } satisfies EntryFields<DefinitionOf<"rule">>),
  object({
    ...definition,
    kind: literal("skill"),
    invocation: skillInvocation,
  } satisfies EntryFields<DefinitionOf<"skill">>),
  object({
    ...described,
    ...agentFields,
    kind: literal("agent"),
    body: instructionDocument,
  } satisfies EntryFields<DefinitionOf<"agent">>),
  object({
    ...texts,
    name: string(),
    kind: literal("guide"),
  } satisfies EntryFields<DefinitionOf<"guide">>),
]);

const documentDefinition: GenericSchema<unknown, DocumentDefinition> = object({
  kind: literal("document"),
  name: string(),
  ...documentFields,
} satisfies EntryFields<DocumentDefinition>);

const factFields = {
  kind: literal("fact"),
  name: string(),
  description: string(),
};

const factDefinition: GenericSchema<
  unknown,
  FactDefinition
> = variant("holds", [
  object({
    ...factFields,
    holds: literal("text"),
    default: optional(pipe(string(), minLength(1))),
  }),
  object({
    ...factFields,
    holds: picklist(["texts", "paths", "globs"]),
    default: optional(pipe(array(string()), minLength(1))),
  }),
]);

// @debt a package can state `former` itself, which goes with the marker texts once engrenage and protomatic define theirs
const formerInstruction = object({
  kind: picklist(["section", "rule", "skill", "agent"]),
  name: string(),
  former: formerEntry,
} satisfies Record<keyof FormerInstruction, unknown>);

/**
 * Shape of each entry of the `agents.instructions` slot: a definition, a
 * document published by name, a fact asked of projects, or an entry upgraded
 * from the former form.
 */
export const instructionContribution: StandardSchemaV1<
  unknown,
  InstructionContribution
> = lazy((input): GenericSchema<unknown, InstructionContribution> => {
  if (!isPlainObject(input)) {
    return instructionDefinition;
  }

  if ("former" in input) {
    return formerInstruction;
  }

  switch (input.kind) {
    case "document": {
      return documentDefinition;
    }

    case "fact": {
      return factDefinition;
    }

    default: {
      return instructionDefinition;
    }
  }
});

/**
 * Version of the instruction contract that definitions are written in.
 */
export const instructionVersion = "2.2";

/**
 * The `agents.instructions` slot, for any extension opening it to state as is,
 * the package holding that extension stated in its `package`.
 */
export const instructionSlot = freeze({
  // @debt nexus holds names unique across packages, so two publishing documents or declaring facts of one name stop the sync, though references name the package
  nameScope: "kind",
  packages: agentsPackageSource,
  version: instructionVersion,
  former: [
    {
      entry: instructionEntry,
      upgrade: (entry: InstructionEntry) => {
        return {
          value: {
            kind: entry.kind,
            name: entry.name,
            former: entry,
          } satisfies FormerInstruction,
        };
      },
    },
  ],
  entry: instructionContribution,
} as const) satisfies SlotDeclaration<InstructionContribution>;

/**
 * Version of the contract rule generators are contributed in.
 */
export const ruleVersion = "1.0";

/**
 * The module a listed package states its rule generators in: apart from its
 * instructions, as nexus takes plain data alone from a key of an export.
 */
export const rulesPackageSource = freeze({
  path: "agents/rules",
} as const) satisfies PackageSource;

/**
 * Shape of each entry of the `agents.rules` slot.
 */
export const ruleContribution: StandardSchemaV1<
  unknown,
  Readonly<AgentRuleGenerator>
> = object({
  name: string(),
  load: custom<AgentRuleGenerator["load"]>(
    isFunction,
    "Expected a function listing the rules to write",
  ),
});

/**
 * The `agents.rules` slot. It opens to no package itself, as nexus versions no
 * slot of modules: `collectContributors` reads those of `rulesPackageSource`.
 */
export const ruleSlot = freeze({
  version: ruleVersion,
  entry: ruleContribution,
} as const) satisfies SlotDeclaration<AgentRuleGenerator>;

/**
 * Version of the contract sites are contributed in.
 */
export const siteVersion = "1.0";

/**
 * Where a listed package states the sites it contributes.
 */
export const sitesPackageSource = freeze({
  path: agentsPackageSource.path,
  key: "sites",
} as const) satisfies PackageSource;

/**
 * Shape of each entry of the `agents.sites` slot.
 */
export const siteContribution: StandardSchemaV1<
  unknown,
  SiteContribution
> = object({
  package: string(),
  name: string(),
  hosts: pipe(array(sitePatternSchema), minLength(1)),
} satisfies EntryFields<SiteContribution>);

/**
 * The `agents.sites` slot, for any extension opening it to state as is, the
 * package holding that extension stated in its `package`.
 */
export const siteSlot = freeze({
  // @debt nexus scopes names by a field of the entry alone, never by its contributor, so each entry restates its package
  nameScope: "package",
  packages: sitesPackageSource,
  version: siteVersion,
  entry: siteContribution,
} as const) satisfies SlotDeclaration<SiteContribution>;

/**
 * The slots a config's `extensions` choose among.
 */
export const contributionSlots = freeze({
  "agents.instructions": instructionSlot,
  "agents.rules": ruleSlot,
  "agents.sites": siteSlot,
} as const);
