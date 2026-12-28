import {
  array,
  boolean,
  custom,
  lazy,
  literal,
  looseObject,
  number,
  object,
  optional,
  picklist,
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

import { markdownComment } from "#foundation/markdown/constants";
import type { BlockSyntax } from "#foundation/blocks";
import type {
  DocumentDefinition,
  DocumentPart,
  DocumentReference,
  FactPart,
  InstructionDefinition,
  InstructionDocument,
} from "#metalbrain/instructions/form";
import type {
  AgentEntry,
  AgentRuleGenerator,
  InstructionEntry,
  InstructionMetadata,
  RuleEntry,
  SectionEntry,
  SkillEntry,
} from "#metalbrain/instructions/ports";
import type {
  FormerInstruction,
  InstructionContribution,
  InstructionKind,
} from "#metalbrain/instructions/types";
import type { WordCapKind } from "#metalbrain/profile";
import type { Directory, File, Globs } from "#types";

// @debt repeats the marker form `toBlockSyntax` derives from a comment syntax, which this layer below `project` cannot reach
/**
 * Syntax of the HTML comments marking blocks in Markdown instruction files.
 */
export const markdownBlocks = freeze({
  open: `${markdownComment[0]} `,
  close: ` ${markdownComment[1]}`,
  padding: "\n\n",
} as const) satisfies BlockSyntax;

// @debt the marker repeats the form of `formatBlockMarker`, which this pure module cannot import from its confined role
/**
 * Marker closing a block in a Markdown instruction file.
 */
export const endMarker = `${markdownBlocks.open}@end${markdownBlocks.close}`;

/**
 * Package of metalbrain, which exports its instruction texts at its root.
 */
export const metalbrainPackage = "@auaust/metalbrain";

/**
 * Directory under which any other package exports its instruction texts.
 */
export const metalbrain = "metalbrain";

/**
 * Directory, among an origin's texts, of the supporting files several
 * skills share.
 */
export const sharedFilesKind = "shared";

/**
 * Frontmatter comment directive naming the keys sync leaves as written.
 */
export const preserveDirective = "@preserve";

// @debt the installed rules, and the default instruction files below, sit under `.claude`, one harness's directory held by the core
/**
 * Directory of the scoped rule files sync installs.
 */
export const rulesDirectory = ".claude/rules" satisfies Directory;

/**
 * Label naming each kind of word-capped text in instructions and reports.
 */
export const wordCapLabels = freeze({
  compass: "Plan **Compass**",
  context: "Issue **Context**",
  doneWhen: "Issue **Done when**",
  comment: "Issue comment",
  backlogEntry: "Backlog entry",
  logEntry: "Agent log entry",
} as const satisfies Record<WordCapKind, string>);

/**
 * The project's root instruction file, read by every agent runtime.
 */
export const agentsFile = "AGENTS.md" satisfies File;

// @debt the main session's shared files sit under `.claude` though `AGENTS.md` names them to every runtime
/**
 * Directory of the files only the main session reads, installed by sync.
 */
export const mainSharedDirectory = ".claude/shared" satisfies Directory;

/**
 * Shared files sync installs for the main session.
 */
export const mainSharedFiles = freeze([
  "request-analysis.md",
  "handoffs.md",
] as const);

/**
 * Directory of local handoff files, kept out of git.
 */
export const handoffsDirectory = ".ai/handoffs/" satisfies Directory;

/**
 * Directory of dispatched agents' report files, shown by git but kept
 * out of commits.
 */
export const reportsDirectory = ".ai/reports/" satisfies Directory;

/**
 * Frontmatter keys sync writes into installed rule files.
 */
export const ruleFrontmatterKeys = freeze(["paths"] as const);

/**
 * Rule installed for each value of the attribution setting, the other one removed.
 */
export const attributionRules = freeze({
  true: "attribution",
  false: "no-attribution",
} as const);

/**
 * Instruction files when the config lists none.
 */
export const defaultInstructionFiles = freeze([
  "AGENTS.md",
  ".claude/rules/**/*.md",
  ".claude/skills/*/*.md",
  ".claude/agents/*.md",
  `${mainSharedDirectory}/*.md`,
] as const) satisfies Globs;

/**
 * Most words an instruction table cell may hold before checks ask to move
 * its rows into a list.
 */
export const tableCellWords = 25;

/**
 * Directory, among an origin's texts, holding the sources of each kind
 * of instruction.
 */
export const instructionDirectories = freeze({
  section: "sections",
  rule: "rules",
  skill: "skills",
  agent: "agents",
} as const satisfies Record<InstructionKind, string>);

/**
 * When an instruction's readers may read a document or rule beyond its body.
 */
export const readNeeds = freeze(["always", "sessions", "condition"] as const);

/**
 * Word cap role of the main session, beside each agent's `agent:<name>`.
 */
export const mainRole = "main";

/**
 * State file, in a workspace's state directory, holding each role's cap on the
 * project's own words it always loads, lowered as roles shrink.
 */
export const wordCapsFileName = "word-caps.json";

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

const definition = {
  ...described,
  title: string(),
  description: string(),
  body: instructionDocument,
};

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
]);

const documentDefinition: GenericSchema<unknown, DocumentDefinition> = object({
  kind: literal("document"),
  name: string(),
  ...documentFields,
} satisfies EntryFields<DocumentDefinition>);

// @debt a package can state `former` itself, which goes with the marker texts once engrenage and protomatic define theirs
const formerInstruction = object({
  kind: picklist(["section", "rule", "skill", "agent"]),
  name: string(),
  former: formerEntry,
} satisfies Record<keyof FormerInstruction, unknown>);

/**
 * Shape of each entry of the `agents.instructions` slot: a definition, a document
 * published by name, or an entry upgraded from the former form.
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

  return input.kind === "document" ? documentDefinition : instructionDefinition;
});

/**
 * Version of the instruction contract that definitions are written in.
 */
export const instructionVersion = "2.0";

/**
 * The `agents.instructions` slot, for any extension opening it to state as is,
 * the package holding that extension stated in its `package`.
 */
export const instructionSlot = freeze({
  // @debt nexus holds names unique across packages, so two publishing documents of one name stop the sync, though references name the package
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
 * The slots a config's `extensions` choose among.
 */
export const contributionSlots = freeze({
  "agents.instructions": instructionSlot,
  "agents.rules": ruleSlot,
} as const);
