import {
  array,
  boolean,
  literal,
  minLength,
  optional,
  pipe,
  record,
  regex,
  strictObject,
  string,
  variant,
  type GenericSchema,
} from "valibot";

import { declare } from "@auaust/nexus/options";

import type { LogDeclaration } from "#tools/records/logs";

const dashedName = pipe(
  string(),
  regex(/^[a-z]+(-[a-z]+)*$/u, "Expected lowercase words joined by dashes"),
);

const filledText = pipe(string(), minLength(1));

const shared = {
  name: dashedName,
  prefix: pipe(string(), regex(/^[A-Z]+$/u, "Expected uppercase letters")),
  purpose: filledText,
  closing: optional(record(dashedName, filledText)),
};

const logSchema: GenericSchema<unknown, LogDeclaration> = variant("kind", [
  strictObject({ kind: literal("observation"), ...shared }),
  strictObject({
    kind: literal("work"),
    ...shared,
    groupsApart: optional(boolean()),
  }),
]);

export const logsSchema = declare(array(logSchema), {
  description: [
    "The logs agents keep beside metalbrain's own, each under a command group of its name.",
    "An `observation` log keeps its entries in `.ai/<name>.yml`; a `work` log takes the backlog's commands and keeps its categories in `.ai/<name>/`, entries merging only within one under `groupsApart`.",
    "`prefix` opens its entry IDs; `closing` names the events closing an entry, each with its meaning, one of which `close` then requires.",
  ],
  optional: { value: [] },
});
