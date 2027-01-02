import { hasOwn } from "@auaust/toolkit/object";

import { metalbrainPackage } from "#instructions/constants";
import { createWordCapsFiller } from "#instructions/utils/createWordCapsFiller.ts";
import { defaultCodeFiles, metalbrainFacts } from "#project/profile/constants";
import type { FactPart } from "#instructions/form/types";
import type { AgentEntry } from "#instructions/ports";
import type { FactValue, MetalbrainProfile } from "#project/profile";

/**
 * What the project's `profile` and registered `agents` state of a fact of
 * metalbrain, none when it is unstated.
 *
 * @throws {Error} Metalbrain declares no such fact, or an argument names nothing.
 */
export function readMetalbrainFact(
  { package: owner, name, args = [] }: FactPart,
  {
    profile,
    agents,
    guides,
    logs,
    renderAgentLimits,
  }: {
    /**
     * The values the facts are read from.
     */
    readonly profile: Pick<
      MetalbrainProfile,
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
     * The name of each guide reaching the project and each installed package
     * stating when it helps.
     */
    readonly guides: readonly string[];
    /**
     * A line on each log the project or a package it lists declares.
     */
    readonly logs: readonly string[];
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
      return profile.compass;
    }

    case "compass-option": {
      return profile.compassOption;
    }

    case "sync-command": {
      return profile.syncCommand;
    }

    case "owners": {
      return profile.owners;
    }

    case "code-files": {
      return profile.codeFiles ?? defaultCodeFiles;
    }

    case "guides": {
      return guides;
    }

    case "declared-logs": {
      return logs;
    }

    case "word-caps": {
      return createWordCapsFiller(profile.wordCaps)(...args);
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
