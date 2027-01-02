import {
  array,
  literal,
  minLength,
  optional,
  pipe,
  record,
  regex,
  strictObject,
  string,
  type GenericSchema,
} from "valibot";

import { declare } from "@auaust/nexus/options";

import type { LogDeclaration } from "#tools/records/logs";

const dashedName = pipe(
  string(),
  regex(/^[a-z]+(-[a-z]+)*$/u, "Expected lowercase words joined by dashes"),
);

const filledText = pipe(string(), minLength(1));

const logSchema: GenericSchema<unknown, LogDeclaration> = strictObject({
  kind: literal("observation"),
  name: dashedName,
  prefix: pipe(string(), regex(/^[A-Z]+$/u, "Expected uppercase letters")),
  purpose: filledText,
  closing: optional(record(dashedName, filledText)),
});

export const logsSchema = declare(array(logSchema), {
  description: [
    "The logs agents keep beside metalbrain's own, each in `.ai/<name>.yml` under a command group of its name.",
    "`prefix` opens its entry IDs; `closing` names the events closing an entry, each with its meaning, one of which `close` then requires.",
  ],
  optional: { value: [] },
});
