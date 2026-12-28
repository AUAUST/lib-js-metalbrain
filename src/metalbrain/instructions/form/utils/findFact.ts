import { findMetalbrainFact } from "#metalbrain/instructions/form/utils/findMetalbrainFact.ts";
import type { FactPart } from "#metalbrain/instructions/form/types";
import type { FactDeclaration, PackageFacts } from "#metalbrain/profile";

/**
 * What metalbrain, or a package among `facts`, declares of a fact, none when its
 * package declares no such fact.
 */
export function findFact(
  fact: Pick<FactPart, "name" | "package">,
  facts: PackageFacts,
): FactDeclaration | undefined {
  return findMetalbrainFact(fact) ?? facts.get(fact.package)?.get(fact.name);
}
