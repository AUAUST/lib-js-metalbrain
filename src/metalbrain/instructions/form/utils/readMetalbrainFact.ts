import { hasOwn } from "@auaust/toolkit/object";

import { defaultCodeFiles, metalbrainFacts } from "#metalbrain/facts/constants";
import { metalbrainPackage } from "#metalbrain/instructions/constants";
import { createWordCapsFiller } from "#metalbrain/instructions/utils/createWordCapsFiller.ts";
import type { FactValue, MetalbrainFacts } from "#metalbrain/facts";
import type { FactPart } from "#metalbrain/instructions/form/types";
import type { AgentEntry } from "#metalbrain/instructions/ports";

/**
 * What the project's `facts` and registered `agents` state of a fact of
 * metalbrain, none when it is unstated.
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
      | "codeFiles"
      | "compass"
      | "compassOption"
      | "owners"
      | "syncCommand"
      | "wordCaps"
    >;
    /**
     * Every registered agent: `agent-limits` holds the active ones and
     * may name any.
     */
    readonly agents: readonly {
      readonly entry: AgentEntry;
      readonly active: boolean;
    }[];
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

    case "compass-option": {
      return facts.compassOption;
    }

    case "sync-command": {
      return facts.syncCommand;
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
        const agent = agents.find((candidate) => {
          return candidate.entry.name === wanted;
        });

        if (agent === undefined) {
          throw new Error(`Unknown agent "${wanted}" of the fact "${name}"`);
        }

        return agent;
      });

      const held = (named.length === 0 ? agents : named)
        .filter(({ active }) => active)
        .map(({ entry }) => entry);

      return held.length === 0 ? undefined : renderAgentLimits(held);
    }
  }
}
