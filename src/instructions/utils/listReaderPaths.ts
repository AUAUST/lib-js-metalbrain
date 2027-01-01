import { isDeepStrictEqual } from "node:util";

import { isString } from "@auaust/toolkit";

import { instructionDirectories } from "#instructions/constants";
import type { InstructionKind } from "#instructions/types";

interface NamedEntry {
  readonly kind: InstructionKind;
  readonly name: string;
  readonly formerNames?: readonly string[] | undefined;
  readonly body?: unknown;
}

/**
 * The path of each entry a rule may name as its reader, under every name it had:
 * no guide, nor an agent sharing a skill's body, has readings of its own.
 */
export function listReaderPaths(
  entries: readonly NamedEntry[],
): readonly string[] {
  const skills = entries.filter(({ kind }) => kind === "skill");

  function sharesBody({ kind, body }: NamedEntry): boolean {
    return (
      kind === "agent" &&
      body !== undefined &&
      (isString(body) ||
        skills.some((skill) => isDeepStrictEqual(skill.body, body)))
    );
  }

  return entries
    .filter((entry) => {
      return entry.kind !== "guide" && !sharesBody(entry);
    })
    .flatMap(({ kind, name, formerNames = [] }) => {
      return [name, ...formerNames].map((known) => {
        return `${instructionDirectories[kind]}/${known}`;
      });
    });
}
