import {
  array,
  check,
  exactOptional,
  fallback,
  looseObject,
  minLength,
  nonEmpty,
  object,
  optional,
  parse,
  pipe,
  regex,
  safeParse,
  strictObject,
  string,
  union,
  unknown,
  type BaseIssue,
  type GenericSchema,
} from "valibot";
import { parse as parseYaml } from "yaml";

import { createRelatedSchema } from "#metalbrain/records/utils/createRelatedSchema.ts";
import { createWaitSchema } from "#metalbrain/records/utils/createWaitSchema.ts";
import { formatRecordTime } from "#metalbrain/records/utils/formatRecordTime.ts";
import { parseRecordId } from "#metalbrain/records/utils/parseRecordId.ts";
import type {
  RecordFieldType,
  RecordKind,
  RecordWait,
} from "#metalbrain/records/types";

type FieldValue = string | readonly string[];

function strictMessage(issue: BaseIssue<unknown>): string {
  return issue.expected === "never"
    ? `unknown key ${issue.received}`
    : `expected an object, received ${issue.received}`;
}

const textSchema = pipe(string(), nonEmpty("expected text"));

const lineSchema = pipe(textSchema, regex(/^[^\n]*$/u, "expected one line"));

const detailSchema = union(
  [textSchema, pipe(array(textSchema), minLength(1, "expected items"))],
  "expected text or a list of texts",
);

const sitesSchema = pipe(
  array(pipe(string(), regex(/^\S+$/u, "expected a site without whitespace"))),
  minLength(1, "expected sites"),
);

const statementsSchema = pipe(
  array(lineSchema),
  minLength(1, "expected statements"),
);

const fieldSchemas = {
  text: textSchema,
  line: exactOptional(lineSchema),
  sites: exactOptional(sitesSchema),
  detail: exactOptional(detailSchema),
  statements: exactOptional(statementsSchema),
} satisfies Record<RecordFieldType, GenericSchema<unknown, FieldValue | undefined>>;

const looseDetailSchema = fallback(
  optional(union([string(), array(unknown())])),
  undefined,
);

const timeSchema = pipe(
  string(),
  regex(
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/u,
    "expected a UTC time as YYYY-MM-DDTHH:MM:SSZ",
  ),
  check((time) => {
    return formatRecordTime(new Date(time)) === time;
  }, "expected an existing time"),
);

const looseGroupSchema = fallback(
  looseObject({
    purpose: fallback(optional(textSchema), undefined),
    taps: fallback(array(unknown()), []),
    entries: fallback(array(unknown()), []),
  }),
  { taps: [], entries: [] },
);

function createIdSchema(namespace: string) {
  return pipe(
    string(),
    check(
      (id) => parseRecordId(id)?.namespace === namespace,
      `expected an ID as ${namespace}-xxxxxx, 6 hex characters`,
    ),
  );
}

function createGroupSchema({ location, namespace, taps }: RecordKind) {
  const tap = strictObject(
    {
      id: createIdSchema(namespace),
      at: timeSchema,
      note: exactOptional(lineSchema),
    },
    strictMessage,
  );

  const keys: Record<string, GenericSchema> = {
    ...("directory" in location && { purpose: textSchema }),
    ...(taps === true && {
      taps: exactOptional(pipe(array(tap), minLength(1, "expected taps"))),
    }),
    entries: array(unknown()),
  };

  return {
    group: strictObject(keys, strictMessage),
    tap,
  };
}

function createEntrySchemas({ namespace, fields, waits }: RecordKind) {
  const declared = Object.entries(fields);

  const entry: GenericSchema<
    unknown,
    { readonly id: string; readonly created: string } & Readonly<
      Record<string, FieldValue | undefined>
    >
  > = strictObject(
    {
      id: createIdSchema(namespace),
      created: timeSchema,
      ...Object.fromEntries(
        declared.map(([key, { type }]) => [key, fieldSchemas[type]]),
      ),
    },
    strictMessage,
  );

  const links: GenericSchema<
    unknown,
    { readonly related?: readonly string[]; readonly wait?: RecordWait }
  > = object({
    related: exactOptional(createRelatedSchema({ namespace })),
    wait: exactOptional(createWaitSchema({ namespace, waits })),
  });

  const details = declared.filter(([, { type }]) => type === "detail");

  const loose: GenericSchema<
    unknown,
    {
      readonly id?: string | undefined;
      readonly created?: string | undefined;
      readonly [key: string]: unknown;
    }
  > = fallback(
    looseObject({
      id: fallback(optional(string()), undefined),
      created: fallback(optional(string()), undefined),
      ...Object.fromEntries(details.map(([key]) => [key, looseDetailSchema])),
    }),
    {},
  );

  return {
    entry,
    links,
    loose,
  };
}

/**
 * The keys of `raw` a `kind` entry holds as links apart from the others; anything
 * but an object is left to the fields.
 */
function splitEntryKeys(kind: RecordKind, raw: unknown) {
  const read = safeParse(looseObject({}), raw);

  if (!read.success) {
    return {
      fields: raw,
      links: {},
    };
  }

  const fields = { ...read.output };

  const links: Record<string, unknown> = {};

  for (const key of ["related", "wait"]) {
    const declared = key === "wait" ? kind.waits !== undefined : kind.related;

    if (!(declared === true && key in fields)) {
      continue;
    }

    links[key] = fields[key];

    delete fields[key];
  }

  return { fields, links };
}

/**
 * A `kind` group file's `content`: its parse error, or its schema issues beside
 * its purpose, valid taps and each entry read loosely and checked alone, its
 * wait apart from its fields, so no departure hides another.
 */
export function parseRecordGroup(kind: RecordKind, content: string) {
  let data: unknown;

  try {
    data = parseYaml(content);
  } catch (error) {
    return {
      kind: "invalid" as const,
      error,
    };
  }

  const schemas = createEntrySchemas(kind);

  const groupSchemas = createGroupSchema(kind);

  const { purpose, taps, entries } = parse(looseGroupSchema, data);

  const strict = safeParse(groupSchemas.group, data);

  return {
    kind: "parsed" as const,
    purpose,
    issues: strict.success ? [] : strict.issues,
    taps: taps.flatMap((raw) => {
      const tap = safeParse(groupSchemas.tap, raw);

      return tap.success ? [tap.output] : [];
    }),
    entries: entries.map((raw) => {
      const loose = parse(schemas.loose, raw);

      const { fields, links } = splitEntryKeys(kind, raw);

      const parsed = safeParse(schemas.entry, fields);

      const linked = safeParse(schemas.links, links);

      return parsed.success && linked.success
        ? {
            loose,
            valid: true as const,
            entry: parsed.output,
            ...linked.output,
          }
        : {
            loose,
            valid: false as const,
            issues: [...(parsed.issues ?? []), ...(linked.issues ?? [])],
          };
    }),
  };
}
