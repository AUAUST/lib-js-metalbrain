import {
  array,
  boolean,
  custom,
  lazy,
  literal,
  looseObject,
  maxLength,
  minEntries,
  minLength,
  number,
  object,
  optional,
  picklist,
  pipe,
  record,
  regex,
  strictObject,
  string,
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
  AgentRuleGenerator,
  LogDeclaration,
  SiteContribution,
} from "#instructions/ports";
import type {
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

/**
 * Shape of each entry of the `agents.instructions` slot: a definition, a document
 * published by name, or a fact asked of projects.
 */
export const instructionContribution: StandardSchemaV1<
  unknown,
  InstructionContribution
> = lazy((input): GenericSchema<unknown, InstructionContribution> => {
  if (!isPlainObject(input)) {
    return instructionDefinition;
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
export const instructionVersion = "2.3";

/**
 * The `agents.instructions` slot, for any extension opening it to state as is,
 * the package holding that extension stated in its `package`.
 */
export const instructionSlot = freeze({
  // @debt nexus holds names unique across packages, so two publishing documents or declaring facts of one name stop the sync, though references name the package
  nameScope: "kind",
  packages: agentsPackageSource,
  version: instructionVersion,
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

const dashedName = pipe(
  string(),
  regex(/^[a-z]+(-[a-z]+)*$/u, "Expected lowercase words joined by dashes"),
);

const filledText = pipe(string(), minLength(1));

const logFields = {
  name: dashedName,
  prefix: pipe(string(), regex(/^[A-Z]+$/u, "Expected uppercase letters")),
  purpose: filledText,
  closing: optional(
    pipe(
      record(dashedName, filledText),
      minEntries(1, "Expected at least one event"),
    ),
  ),
};

type DeclaredLog<Kind extends LogDeclaration["kind"]> = Extract<
  LogDeclaration,
  { readonly kind: Kind }
>;

const observationLogFields = {
  kind: literal("observation"),
  ...logFields,
} satisfies EntryFields<DeclaredLog<"observation">>;

const workLogFields = {
  kind: literal("work"),
  ...logFields,
  groupsApart: optional(boolean()),
} satisfies EntryFields<DeclaredLog<"work">>;

/**
 * A log as a config declares it, refusing any other field.
 */
export const statedLogSchema: GenericSchema<unknown, LogDeclaration> = variant(
  "kind",
  [strictObject(observationLogFields), strictObject(workLogFields)],
);

/**
 * Version of the contract logs are contributed in.
 */
export const logVersion = "1.0";

/**
 * Where a listed package states the logs it declares.
 */
export const logsPackageSource = freeze({
  path: agentsPackageSource.path,
  key: "logs",
} as const) satisfies PackageSource;

/**
 * Shape of each entry of the `agents.logs` slot.
 */
export const logContribution: StandardSchemaV1<
  unknown,
  LogDeclaration
> = variant("kind", [object(observationLogFields), object(workLogFields)]);

/**
 * The `agents.logs` slot, for any extension opening it to state as is.
 */
export const logSlot = freeze({
  packages: logsPackageSource,
  version: logVersion,
  entry: logContribution,
} as const) satisfies SlotDeclaration<LogDeclaration>;

/**
 * Key of a `package.json` under which a package states when it helps, to every
 * project it is installed in, listed in its config or not.
 */
export const helpManifestKey = "metalbrain";

/**
 * Most characters a package may say it helps in.
 */
export const helpLength = 160;

/**
 * What a package states under `helpManifestKey`: plain text on one line, as it
 * reaches agents from packages nobody chose. Every `1.x` version is read.
 */
export const helpStatement: GenericSchema<
  unknown,
  { readonly version: string; readonly helps: string }
> = object({
  version: pipe(
    string(),
    regex(/^1\.\d+$/u, 'Expected a version this metalbrain reads, as "1.0"'),
  ),
  helps: pipe(
    string(),
    regex(/\S/u, "Expected when the package helps"),
    regex(
      /^[^\p{C}\p{Zl}\p{Zp}]*$/u,
      "Expected one line of plain text, without control characters",
    ),
    maxLength(helpLength, `Expected at most ${helpLength} characters`),
  ),
});

/**
 * The slots a config's `extensions` choose among.
 */
export const contributionSlots = freeze({
  "agents.instructions": instructionSlot,
  "agents.rules": ruleSlot,
  "agents.sites": siteSlot,
  "agents.logs": logSlot,
} as const);
