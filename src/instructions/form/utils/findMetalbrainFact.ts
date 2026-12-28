import { hasOwn } from "@auaust/toolkit/object";

import { metalbrainPackage } from "#instructions/constants";
import { metalbrainFacts } from "#project/profile/constants";
import type { FactPart } from "#instructions/form/types";
import type { FactDeclaration } from "#project/profile";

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
