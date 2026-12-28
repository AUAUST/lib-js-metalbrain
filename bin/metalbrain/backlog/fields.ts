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
    description: "sites, comma-separated or one per --sites: `<path>`, `<path>:<line>` or `<path>:<start>-<end>` from the project root, naming an existing file or directory; issues as any issue reference: `123`, `#123`, `toolkit.123`, `<owner>/<repo>#123` or their URL; whole repositories as `<owner>/<repo>` or their URL",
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
