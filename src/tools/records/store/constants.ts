import { freeze } from "@auaust/toolkit/object";

import type { RecordKindBase } from "#tools/records/store/types";

/**
 * Most words of one item of a `statements` field: room for a fact or a lead and
 * its source, too few for an argument.
 */
export const statementWordCap = 25;

/**
 * Most words of the reason an entry waits, short enough for a list to print.
 */
export const waitReasonWordCap = 15;

/**
 * The `facts` field of the kinds whose entries rest on facts a later agent relies
 * on without re-deriving them.
 */
export const facts = freeze({
  type: "statements",
  description: `a fact the entry rests on, true read out of any context, with its source, on one line of at most ${statementWordCap} words`,
} as const);

/**
 * The `leads` field of the kinds holding `facts`: observations a later agent
 * checks or weighs, never binding.
 */
export const leads = freeze({
  type: "statements",
  description: `an observation to check or weigh, naming where and when it was seen, never the user, on one line of at most ${statementWordCap} words`,
} as const);

/**
 * Extension of every group file and index in a kind's directory.
 */
export const recordFileExtension = ".yml";

/**
 * Basename of a kind's index, reserved so no group takes it.
 */
export const recordIndexName = "index";

/**
 * Entries and taps a grouped value needs to count as recurring.
 */
export const recurringEntryCount = 3;

/**
 * Least similarity, from 0 to 1, at which an entry counts as similar.
 */
export const similarityThreshold = 0.2;

/**
 * Most similar entries listed for one query.
 */
export const similarLimit = 3;

/**
 * What every record kind of work fixes: entries open until done, taking sites,
 * waits and relations. A kind is declared by spreading it.
 */
export const workKind = freeze({
  fields: freeze({
    title: freeze({
      type: "text",
      description: "the claim: the problem or need, stated exactly",
    }),
    sites: freeze({
      type: "sites",
      description: "sites: `<path>`, `<path>:<line>` or `<path>:<start>-<end>` from the project root, `<owner>/<repo>#<n>` issues or `<owner>/<repo>` repositories",
    }),
    why: freeze({ type: "detail", description: "context" }),
    want: freeze({ type: "detail", description: "expected outcome" }),
    done: freeze({
      type: "detail",
      description: "completion or obsolescence condition",
    }),
    facts,
    leads,
  }),
  detailLimit: 3,
  wordCap: "backlogEntry",
  title: "title",
  search: freeze({
    weights: freeze({
      id: 4,
      title: 3,
      category: 3,
      want: 1.5,
      why: 1,
      done: 1,
      sites: 1,
      facts: 1,
      leads: 1,
    }),
    group: "category",
  }),
  taps: true,
  related: true,
  waits: freeze({
    user: freeze({
      description: "an answer",
      asks: true,
    }),
    environment: freeze({
      description: "an unreachable tool",
    }),
    upstream: freeze({
      description: "another repo",
    }),
    design: freeze({ description: "an open one" }),
  }),
} as const) satisfies RecordKindBase;

/**
 * What every record kind of observations fixes: entries kept until something
 * takes them up, counted by subject. Only metalbrain's own kinds replace its
 * `fields` and `search`.
 */
export const observationKind = freeze({
  fields: freeze({
    subject: freeze({
      type: "text",
      description: "what the entry is about, in a few words",
    }),
    observed: freeze({ type: "text", description: "what was observed" }),
    facts,
    leads,
  }),
  detailLimit: 0,
  wordCap: "logEntry",
  title: "subject",
  groupBy: "subject",
  search: freeze({
    weights: freeze({
      id: 4,
      subject: 3,
      observed: 1.5,
      facts: 1,
      leads: 1,
    }),
  }),
  taps: true,
} as const) satisfies RecordKindBase;
