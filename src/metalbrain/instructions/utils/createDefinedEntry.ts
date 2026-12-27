import { isString } from "@auaust/toolkit";
import { omit } from "@auaust/toolkit/object";

import {
  readMetalbrainFact,
  type InstructionDefinition,
} from "#metalbrain/instructions/form";
import type { MetalbrainFacts } from "#metalbrain/facts";
import type { InstructionEntry } from "#metalbrain/instructions/ports";

function refuseTable(): never {
  throw new Error("`paths` take no table of agents");
}

/**
 * The registry entry of a definition: what it states but its texts, its globs
 * read from the facts, a rule whose globs resolve to none not applying.
 */
export function createDefinedEntry(
  definition: InstructionDefinition,
): InstructionEntry {
  if (definition.kind === "agent") {
    return omit(definition, "body");
  }

  if (definition.kind !== "rule") {
    return omit(definition, "body", "title", "description");
  }

  const { paths } = definition;

  const rule = omit(definition, "body", "title", "description", "paths");

  if (paths === undefined) {
    return rule;
  }

  function readPaths(facts: MetalbrainFacts): readonly string[] {
    return (paths ?? []).flatMap((path) => {
      return isString(path)
        ? path
        : (readMetalbrainFact(path, {
            facts,
            agents: [],
            renderAgentLimits: refuseTable,
          }) ?? []);
    });
  }

  return {
    ...rule,
    paths: readPaths,
    when: (facts) => readPaths(facts).length > 0,
  };
}
