import { safeParse, type BaseIssue, type GenericSchema } from "valibot";

import { isPlainObject } from "@auaust/toolkit";

type Path = readonly string[];

function listIssueKeys(
  { type, expected, path, issues }: BaseIssue<unknown>,
  parent: Path,
): readonly Path[] {
  const keys = [...parent, ...(path ?? []).map(({ key }) => String(key))];

  const isUnknownKey = (
    type === "strict_object" &&
    expected === "never" &&
    isPlainObject(path?.at(-1)?.input)
  );

  return isUnknownKey
    ? [keys]
    : (issues ?? []).flatMap((issue) => listIssueKeys(issue, keys));
}

/**
 * The paths of the keys `schema` refuses in `value` for not knowing them, those
 * only one member of a union refuses included; an object names its first alone.
 */
export function listUnknownKeys(
  schema: GenericSchema,
  value: unknown,
): readonly Path[] {
  const { issues = [] } = safeParse(schema, value);

  return issues.flatMap((issue) => listIssueKeys(issue, []));
}
