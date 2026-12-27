import { hasOwn } from "@auaust/toolkit/object";

import { metalbrainFacts } from "#metalbrain/facts/constants";
import { metalbrainPackage } from "#metalbrain/instructions/constants";
import type { FactDeclaration } from "#metalbrain/facts";
import type { FactPart } from "#metalbrain/instructions/form/types";

/**
 * What metalbrain declares of a fact, none when it is not one of its own.
 */
export function findMetalbrainFact({
  package: owner,
  name,
}: Pick<FactPart, "name" | "package">): FactDeclaration | undefined {
  const declared: Readonly<Record<string, FactDeclaration>> = metalbrainFacts;

  return owner === metalbrainPackage && hasOwn(declared, name)
    ? declared[name]
    : undefined;
}
