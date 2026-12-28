import { getPackageName } from "#metalbrain/instructions/utils/getPackageName.ts";
import type { InstructionSlot } from "#metalbrain/instructions/types";
import type {
  FactDeclaration,
  FactValue,
  PackageFacts,
} from "#metalbrain/profile";

/**
 * Every fact the packages of `registry` declare, whether or not their extensions
 * are active, each at its default.
 */
export function listDeclaredFacts(
  registry: Pick<InstructionSlot<never>, "leftOut" | "registered">,
): PackageFacts {
  const facts = new Map<
    string,
    Map<string, FactDeclaration & { readonly value?: FactValue }>
  >();

  for (const { entry, extension, formerNames = [] } of [
    ...registry.registered("agents.instructions"),
    ...registry.leftOut("agents.instructions"),
  ]) {
    if (entry.kind !== "fact") {
      continue;
    }

    const owner = getPackageName(extension);
    const declared = facts.get(owner) ?? new Map();

    const { holds, default: value } = entry;

    const fact = {
      holds,
      ...(value === undefined ? { isOptional: true } : { value }),
    };

    for (const name of [entry.name, ...formerNames]) {
      declared.set(name, fact);
    }

    facts.set(owner, declared);
  }

  return facts;
}
