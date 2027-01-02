import { freeze } from "@auaust/toolkit/object";

import { facts, leads, observationKind } from "#tools/records/store/constants";
import type { RecordKind } from "#tools/records/store";

const subject = freeze({
  type: "text",
  description: "what the entry is about, in a few words",
} as const);

export const friction = freeze({
  ...observationKind,
  name: "friction",
  namespace: "FR",
  purpose: "Retries and workarounds tools and the environment cost.",
  location: freeze({ file: ".ai/friction.yml" }),
  fields: freeze({
    subject,
    tried: freeze({ type: "text", description: "what you tried" }),
    stopped: freeze({
      type: "text",
      description: "what stopped it and how you got past",
    }),
  }),
  search: freeze({
    weights: freeze({
      id: 4,
      subject: 3,
      stopped: 1.5,
      tried: 1,
    }),
  }),
} as const) satisfies RecordKind;

export const discarded = freeze({
  ...observationKind,
  name: "discarded",
  namespace: "DS",
  purpose: "Solutions set aside, with why.",
  location: freeze({ file: ".ai/discarded.yml" }),
  fields: freeze({
    subject,
    need: freeze({ type: "text", description: "the need it would meet" }),
    reason: freeze({ type: "text", description: "why it was set aside" }),
    facts,
    leads,
  }),
  search: freeze({
    weights: freeze({
      id: 4,
      subject: 3,
      need: 1.5,
      reason: 1,
      facts: 1,
      leads: 1,
    }),
  }),
} as const) satisfies RecordKind;

export const pending = freeze({
  ...observationKind,
  name: "pending",
  namespace: "PD",
  purpose: "Work left to others or later, with its owner.",
  location: freeze({ file: ".ai/pending.yml" }),
  fields: freeze({
    subject,
    what: freeze({ type: "text", description: "the work left" }),
    why: freeze({ type: "text", description: "why it was left" }),
    owner: freeze({
      type: "line",
      description: "the issue, backlog entry or task it belongs to",
      requiredOnAdd: true,
    }),
  }),
  search: freeze({
    weights: freeze({
      id: 4,
      subject: 3,
      owner: 2,
      what: 1.5,
      why: 1,
    }),
  }),
} as const) satisfies RecordKind;

export const missing = freeze({
  ...observationKind,
  name: "missing",
  namespace: "MI",
  purpose: "Capabilities the work needed and lacked.",
  location: freeze({ file: ".ai/missing.yml" }),
  fields: freeze({
    subject: freeze({
      type: "text",
      description: "the capability missed, in a few words",
    }),
    need: freeze({ type: "text", description: "what the work needed it for" }),
    instead: freeze({
      type: "text",
      description: "what was built or done instead, with its site",
    }),
  }),
  search: freeze({
    weights: freeze({
      id: 4,
      subject: 3,
      need: 1.5,
      instead: 1,
    }),
  }),
} as const) satisfies RecordKind;

export const instructionLapse = freeze({
  ...observationKind,
  name: "instruction-lapse",
  namespace: "IL",
  purpose: "Departures from the instructions or the request.",
  location: freeze({ file: ".ai/instruction-lapse.yml" }),
  fields: freeze({
    subject,
    happened: freeze({ type: "text", description: "what happened" }),
    expected: freeze({
      type: "text",
      description: "what should have happened",
    }),
  }),
  search: freeze({
    weights: freeze({
      id: 4,
      subject: 3,
      happened: 1.5,
      expected: 1.5,
    }),
  }),
} as const) satisfies RecordKind;

export const logKinds = freeze([
  friction,
  discarded,
  pending,
  missing,
  instructionLapse,
] as const);
