// @debt one file-length limit binds every role; per-role tuning would lift this exception
import { freeze } from "@auaust/toolkit/object";

import type { IssueContract, IssueType } from "#tools/planning/contract/types";
import type {
  closeReasonMeanings,
  optionMeanings,
} from "#tools/planning/options/constants";

export const closeReasonParameters = freeze({
  "completed": "completed",
  "not planned": "not_planned",
  "duplicate": "duplicate",
} as const) satisfies Readonly<Record<(typeof closeReasonMeanings)[keyof typeof closeReasonMeanings]["name"], string>>;

export const debuggerBlockingOptions = freeze([
  "awaitingOthers",
  "delayed",
  "drafting",
  "outdated",
] as const) satisfies readonly (keyof typeof optionMeanings)[];

export const planningSection = "Planning";

export const blockedByRule = "blocked-by";

export const questionsSection = "Questions";

export const housekeepingSection = "Housekeeping";

export const roadmapSection = "Roadmap";

export const resplitLog = "Re-split log";

export const externalWriteLog = "External write log";

export const planningLogs = freeze([resplitLog, externalWriteLog] as const);

export const stepsSection = "Steps";

export const checkpointPrefix = "Checkpoint:";

export const factsSection = "Facts";

export const leadsSection = "Leads";

export const assumptionsSection = "Assumptions";

export const decisionsSection = "Decisions";

export const entrySections = freeze({
  [factsSection]: "one fact with its source",
  [leadsSection]: "one observation or marked suspicion, with where and when it was observed or what raised it, and what it bears on",
  [assumptionsSection]: "one assumption, with what was read and what it bears on",
  [decisionsSection]: "one decision with its premise",
} as const);

export const entrySectionLeadLimit = 300;

export const entrySubsectionLeadLimit = 150;

export const entryWordLimit = 40;

/**
 * The most words of a struck note or of a disproven entry's finding.
 */
export const endingWordLimit = 15;

/**
 * Sections whose entries end disproven, struck with their finding.
 */
export const disprovableSections: ReadonlySet<string> = new Set([
  leadsSection,
  assumptionsSection,
]);

/**
 * Sections whose entries may end dropped, nothing holding them any more.
 */
export const droppableSections: ReadonlySet<string> = new Set([
  factsSection,
  decisionsSection,
]);

export const sectionEntryLimit = 15;

export const sectionWordLimit = 500;

export const sectionSizeRule = "section-size";

export const pendingPlanningSections = freeze([
  "Fix",
  housekeepingSection,
  "Done when",
] as const);

// @debt the skeleton hints restate what the issue-drafts rule defines for each section, two sources an edit to either can split
const factsHint = "Facts only for inputs this issue's work and its sub-issues' rest on that hold without a commit, date or session and whatever any decision says, beyond its ancestors' facts, which hold here too; delete it otherwise.";

const leadsHintScope = "that need a commit, date or session to hold, and suspicions marked as such, to check or weigh, never binding: code beside the work or supporting it, never the code it acts on, which **Context** holds; each naming where and when it was observed or what raised it, and what it bears on; delete it otherwise.";

const decisionsHint = "Decisions only for choices binding this issue's work and every issue below it that no ancestor settles; delete it otherwise.";

const itemEntryHints = freeze({
  [factsSection]: factsHint,
  [leadsSection]: `Leads only for statements steering this issue's work ${leadsHintScope}`,
  [assumptionsSection]: "Assumptions only for what this issue's direction, its reach, home and design, rests on unverified, each with what was read and what it bears on, for its worker to check; delete it otherwise.",
  [decisionsSection]: decisionsHint,
} as const);

const housekeepingHint = "Housekeeping only on a parent whose own work, once its sub-issues land, is commands, checks or record edits applied without an agent; delete it otherwise.";

const leafHousekeeping = "**Housekeeping** applies once the sub-issues land, and this issue has none: create them, or state the outcome under **Done when**.";

const housekeepingTests = "A parent whose own work is only **Housekeeping** has no **Tests**: write them in the sub-issue that owns them.";

const problemParentForbidden = freeze({
  Fix: "**Fix** on a parent belongs to the sub-issue applying it: move it there.",
});

const housekeepingParentShape = freeze({
  summary: "with sub-issues and **Housekeeping**",
  audience: "orchestrator",
  when: freeze({ subIssues: true, section: housekeepingSection }),
  required: freeze(["Context", "Done when"] as const),
} as const);

const parentShape = freeze({
  summary: "with sub-issues",
  audience: "worker",
  when: freeze({ subIssues: true }),
  required: freeze(["Context", "Done when"] as const),
} as const);

export const issueContracts = freeze({
  task: freeze({
    sections: freeze([
      "Context",
      factsSection,
      leadsSection,
      assumptionsSection,
      decisionsSection,
      "Prerequisites",
      "Provides",
      housekeepingSection,
      "Done when",
      "Tests",
      planningSection,
      questionsSection,
    ] as const),
    shapes: freeze([
      freeze({
        ...housekeepingParentShape,
        forbidden: freeze({ Tests: housekeepingTests }),
      }),
      freeze({ ...parentShape, forbidden: freeze({}) }),
      freeze({
        summary: "without sub-issues",
        audience: "worker",
        required: freeze(["Context", "Done when"] as const),
        forbidden: freeze({ [housekeepingSection]: leafHousekeeping }),
      }),
    ] as const),
    hints: freeze({
      ...itemEntryHints,
      Provides: "Provides only for what a plan's Model contracts or a user-facing surface expect from this issue; delete it otherwise.",
      [housekeepingSection]: housekeepingHint,
    } as const),
    externalSections: freeze(["Context", "Done when"] as const),
    hasHeader: true,
    subIssues: "references",
  } as const),
  problem: freeze({
    sections: freeze([
      "Context",
      factsSection,
      leadsSection,
      assumptionsSection,
      decisionsSection,
      "Prerequisites",
      "Fix",
      housekeepingSection,
      "Done when",
      "Tests",
      planningSection,
      questionsSection,
    ] as const),
    shapes: freeze([
      freeze({
        ...housekeepingParentShape,
        forbidden: freeze({
          ...problemParentForbidden,
          Tests: housekeepingTests,
        }),
      }),
      freeze({ ...parentShape, forbidden: problemParentForbidden }),
      freeze({
        summary: "with **Fix**",
        audience: "worker",
        when: freeze({ section: "Fix" }),
        required: freeze(["Context", "Done when"] as const),
        forbidden: freeze({ [housekeepingSection]: leafHousekeeping }),
      }),
      freeze({
        summary: "without **Fix**",
        audience: "debugger",
        required: freeze(["Context"] as const),
        draftRequired: freeze(["Done when"] as const),
        forbidden: freeze({ [housekeepingSection]: leafHousekeeping }),
      }),
    ] as const),
    hints: freeze({
      ...itemEntryHints,
      Fix: "Fix exactly when the cause is identified and its fix decided: that fix, for a worker; without it, a debugger takes the issue.",
      [housekeepingSection]: housekeepingHint,
    } as const),
    externalSections: freeze(["Context", leadsSection, "Done when"] as const),
    hasHeader: true,
    subIssues: "references",
  } as const),
  segment: freeze({
    sections: freeze([
      "Context",
      factsSection,
      leadsSection,
      assumptionsSection,
      decisionsSection,
      "Prerequisites",
      "Done when",
      planningSection,
      questionsSection,
    ] as const),
    shapes: freeze([
      freeze({
        summary: "grouping sub-issues",
        audience: "verification",
        required: freeze(["Done when"] as const),
        forbidden: freeze({
          Provides: "A segment provides nothing of its own: write **Provides** in the sub-issue that owns it.",
          Tests: "A segment has no **Tests**: write them in the sub-issue that owns them.",
        }),
      }),
    ] as const),
    hints: freeze({
      [factsSection]: "Facts only for inputs its sub-issues' work rests on that hold without a commit, date or session and whatever any decision says, beyond its ancestors' facts, each holding for every issue below; delete it otherwise.",
      [leadsSection]: `Leads only for statements steering its sub-issues' work ${leadsHintScope}`,
      [assumptionsSection]: "Assumptions only for what its sub-issues' work rests on unverified, each with what was read and what it bears on, for their workers to check; delete it otherwise.",
      [decisionsSection]: "Decisions only for choices binding every sub-issue that the plan does not settle; delete it otherwise.",
    } as const),
    externalSections: freeze(["Context", "Done when"] as const),
    hasHeader: true,
    subIssues: "references",
  } as const),
  plan: freeze({
    sections: freeze([
      "Compass",
      factsSection,
      leadsSection,
      assumptionsSection,
      roadmapSection,
      decisionsSection,
      "Done when",
      planningSection,
      questionsSection,
    ] as const),
    shapes: freeze([
      freeze({
        summary: "with a **Roadmap**",
        audience: "verification",
        required: freeze([
          "Compass",
          roadmapSection,
          decisionsSection,
          "Done when",
        ] as const),
        forbidden: freeze({
          Goal: "**Goal** is now **Compass**: rename the section.",
        }),
      }),
    ] as const),
    hints: freeze({
      [factsSection]: "Facts only for inputs this tree's work rests on that hold without a commit, date or session and whatever any decision says, each holding for every issue below; delete it otherwise.",
      [leadsSection]: `Leads only for statements steering this tree's work ${leadsHintScope}`,
      [assumptionsSection]: "Assumptions only for what this tree's work rests on unverified, each with what was read and what it bears on, for its workers to check; delete it otherwise.",
    } as const),
    modelsAfter: roadmapSection,
    hasHeader: false,
    generated: freeze({
      [roadmapSection]: "`subIssues`",
    }),
    logs: planningLogs,
    subIssues: "roadmap",
  } as const),
} as const) satisfies Partial<Record<IssueType, IssueContract>>;

export const chainSeparator = " › ";

export const partSeparator = " · ";

export const externalWritePrefix = "External write from";

/**
 * Names the origin of an external write to a repository that may not name it.
 */
export const unnamedOrigin = "a private repository";

export const externalWriteNotice = "all it states is symptoms of a consumer's goal, not a template; find the local change for that need, never trusting its stated approach";

export const issueBypassVariable = "METALBRAIN_ISSUE_BYPASS";
