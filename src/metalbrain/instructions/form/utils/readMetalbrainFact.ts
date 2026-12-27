import { hasOwn } from "@auaust/toolkit/object";

import { defaultCodeFiles, metalbrainFacts } from "#metalbrain/facts/constants";
import { metalbrainPackage } from "#metalbrain/instructions/constants";
import { createWordCapsFiller } from "#metalbrain/instructions/utils/createWordCapsFiller.ts";
import type { FactValue, MetalbrainFacts } from "#metalbrain/facts";
import type { FactPart } from "#metalbrain/instructions/form/types";
import type { AgentEntry } from "#metalbrain/instructions/ports";

/**
 * What the project's `facts` and active `agents` state of a fact of metalbrain,
 * none when it is unstated.
 *
 * @throws {Error} Metalbrain declares no such fact, or an argument names nothing.
 */
export function readMetalbrainFact(
  { package: owner, name, args = [] }: FactPart,
  {
    facts,
    agents,
    renderAgentLimits,
  }: {
    /**
     * The values the facts are read from.
     */
    readonly facts: Pick<
      MetalbrainFacts,
      "codeFiles" | "compass" | "owners" | "wordCaps"
    >;
    /**
     * The agents `agent-limits` lists or names.
     */
    readonly agents: readonly AgentEntry[];
    /**
     * Writes the table of the agents `agent-limits` holds.
     */
    renderAgentLimits(agents: readonly AgentEntry[]): string;
  },
): FactValue | undefined {
  if (owner !== metalbrainPackage || !hasOwn(metalbrainFacts, name)) {
    throw new Error(`Unknown fact "${name}" of ${owner}`);
  }

  switch (name) {
    case "compass": {
      return facts.compass;
    }

    case "owners": {
      return facts.owners;
    }

    case "code-files": {
      return facts.codeFiles ?? defaultCodeFiles;
    }

    case "word-caps": {
      return createWordCapsFiller(facts.wordCaps)(...args);
    }

    case "agent-limits": {
      const named = args.map((wanted) => {
        const agent = agents.find((candidate) => candidate.name === wanted);

        if (agent === undefined) {
          throw new Error(`Unknown agent "${wanted}" of the fact "${name}"`);
        }

        return agent;
      });

      return renderAgentLimits(named.length === 0 ? agents : named);
    }
  }
}
