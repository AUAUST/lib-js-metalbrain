import { freeze } from "@auaust/toolkit/object";

import { markdownComment } from "#foundation/markdown/constants";
import type { BlockSyntax } from "#foundation/blocks";
import type { DocumentPart } from "#instructions/form";
import type { InstructionKind } from "#instructions/types";
import type { WordCapKind } from "#project/profile";
import type { Directory, File, Globs } from "#types";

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
 * The slot deciding a region kept while the project plans.
 */
export const planningCondition = freeze({
  kind: "condition",
  test: {
    kind: "extension",
    package: metalbrainPackage,
    name: "@auaust/metalbrain/planning",
  },
} as const satisfies DocumentPart);

/**
 * The slots of a text whose readers always weigh and examine by the methods of
 * metalbrain's documents.
 */
export const analysisSlots = freeze({
  "analysis": {
    kind: "read",
    need: "always",
    documents: [{ package: metalbrainPackage, document: "analysis" }],
  },
  "request-analysis": {
    kind: "read",
    need: "always",
    documents: [{ package: metalbrainPackage, document: "request-analysis" }],
  },
} as const satisfies Readonly<Record<string, DocumentPart>>);

/**
 * The slots reading, on a condition, the documents several skills consult,
 * by document.
 */
export const consultedDocuments = freeze({
  "architecture-review": {
    kind: "read",
    need: "condition",
    documents: [
      { package: metalbrainPackage, document: "architecture-review" },
    ],
  },
  "dispatching": {
    kind: "read",
    need: "condition",
    documents: [{ package: metalbrainPackage, document: "dispatching" }],
  },
  "foreign-checkouts": {
    kind: "read",
    need: "condition",
    documents: [{ package: metalbrainPackage, document: "foreign-checkouts" }],
  },
  "housekeeping": {
    kind: "read",
    need: "condition",
    documents: [{ package: metalbrainPackage, document: "housekeeping" }],
  },
} as const satisfies Readonly<Record<string, DocumentPart>>);

/**
 * The slots of a text whose readers always dispatch agents into worktrees.
 */
export const dispatchSlots = freeze({
  "dispatching": {
    kind: "read",
    need: "always",
    documents: [{ package: metalbrainPackage, document: "dispatching" }],
  },
  "worktree-dispatch": {
    kind: "read",
    need: "always",
    documents: [{ package: metalbrainPackage, document: "worktree-dispatch" }],
  },
} as const satisfies Readonly<Record<string, DocumentPart>>);

/**
 * The slots taking the text of the documents several skills hold, by document.
 */
export const placedDocuments = freeze({
  delivery: {
    kind: "place",
    document: { package: metalbrainPackage, document: "delivery" },
  },
  design: {
    kind: "place",
    document: { package: metalbrainPackage, document: "design" },
  },
  dispatched: {
    kind: "place",
    document: { package: metalbrainPackage, document: "dispatched" },
  },
} as const satisfies Readonly<Record<string, DocumentPart>>);

/**
 * Owner named by the references to the texts of the project's own entries, a
 * name no package can take.
 */
export const projectOwner = "#project";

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
 * Directory of a definitions folder holding the documents its package publishes.
 */
export const documentDefinitionsFolder = "documents";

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
 * Most words an instruction's title may hold.
 */
export const titleWords = 8;

/**
 * Most words an instruction's description may hold: a skill's or an agent's also
 * carries the conditions for invoking it.
 */
export const descriptionWords = freeze({
  section: 30,
  rule: 30,
  guide: 30,
  skill: 100,
  agent: 100,
} as const satisfies Record<InstructionKind, number>);

/**
 * Directory, among an origin's texts, holding the sources of each kind
 * of instruction.
 */
export const instructionDirectories = freeze({
  section: "sections",
  rule: "rules",
  skill: "skills",
  agent: "agents",
  guide: "guides",
} as const satisfies Record<InstructionKind, string>);

/**
 * When an instruction's readers may read a document or rule beyond its body.
 */
export const readNeeds = freeze(["always", "sessions", "condition"] as const);

/**
 * The Claude tools of the agents that read, run and edit.
 */
export const claudeAgentTools = freeze([
  "Bash",
  "Read",
  "Edit",
  "Write",
  "Skill",
  "ToolSearch",
] as const);

/**
 * The Claude tools reaching the web.
 */
export const claudeWebTools = freeze(["WebSearch", "WebFetch"] as const);

/**
 * Word cap role of the main session, beside each agent's `agent:<name>`.
 */
export const mainRole = "main";

/**
 * State file, in a workspace's state directory, holding each role's cap on the
 * project's own words it always loads, lowered as roles shrink.
 */
export const wordCapsFileName = "word-caps.json";
