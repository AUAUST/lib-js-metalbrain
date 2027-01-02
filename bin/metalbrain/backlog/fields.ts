import { option } from "@auaust/extendo";

import { facts, leads } from "#tools/records/store/constants";

/**
 * The options setting the fields of a backlog entry.
 */
export const fieldOptions = [
  option({
    name: "sites",
    type: "string",
    placeholder: "sites",
    description: "`<path>[:<line>[-<end>]]` from the project root, issue as `123` or `<owner>/<repo>#123`, or `<owner>/<repo>`",
    multiple: true,
    separator: ",",
  }),
  option({
    name: "why",
    type: "string",
    placeholder: "text",
    description: "context",
    multiple: true,
  }),
  option({
    name: "want",
    type: "string",
    placeholder: "text",
    description: "expected outcome",
    multiple: true,
  }),
  option({
    name: "done",
    type: "string",
    placeholder: "text",
    description: "completion or obsolescence condition",
    multiple: true,
  }),
  option({
    name: "facts",
    type: "string",
    placeholder: "fact",
    description: facts.description,
    multiple: true,
  }),
  option({
    name: "leads",
    type: "string",
    placeholder: "lead",
    description: leads.description,
    multiple: true,
  }),
] as const;
