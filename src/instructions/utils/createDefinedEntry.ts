import { isString } from "@auaust/toolkit";
import { omit } from "@auaust/toolkit/object";

import { readFact, type InstructionDefinition } from "#instructions/form";
import type { InstructionEntry } from "#instructions/ports";
import type { MetalbrainProfile } from "#project/profile";

function refuseTable(): never {
  throw new Error("`paths` take no table of agents");
}

/**
 * The registry entry of a definition: what it states but its texts, its globs
 * read from the profile, a rule whose globs resolve to none not applying.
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

  function readPaths(profile: MetalbrainProfile): readonly string[] {
    return (paths ?? []).flatMap((path) => {
      return isString(path)
        ? path
        : (readFact(path, {
            profile,
            agents: [],
            guides: [],
            logs: [],
            renderAgentLimits: refuseTable,
          }) ?? []);
    });
  }

  return {
    ...rule,
    paths: readPaths,
    when: (profile) => readPaths(profile).length > 0,
  };
}
