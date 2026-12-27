import { safeParse, type GenericSchema } from "valibot";

import { isString } from "@auaust/toolkit";

import { instructionContribution } from "#metalbrain/instructions/constants";

/**
 * Each `kind` an entry of the instruction slot states, for itself or a part it
 * holds, that this metalbrain does not know; none when it states only known ones.
 */
export function listUnknownKinds(entry: unknown): readonly string[] {
  const {
    issues = [],
  } = safeParse(instructionContribution as GenericSchema, entry);

  const kinds = issues.flatMap(({ type, path, input }) => {
    return type === "variant" && path?.at(-1)?.key === "kind" && isString(input)
      ? input
      : [];
  });

  return [...new Set(kinds)];
}
