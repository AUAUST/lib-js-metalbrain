import { isArray, isPlainObject } from "@auaust/toolkit";
import type { Contribution, EntryShape } from "@auaust/nexus/extensions";

import {
  instructionVersion,
  metalbrainPackage,
} from "#metalbrain/instructions/constants";
import { listUnknownKinds } from "#metalbrain/instructions/utils/listUnknownKinds.ts";
import type { ContributionFinding } from "#metalbrain/instructions/types";

function getBreaking(version: string): string | undefined {
  return version.split(".")[0];
}

// @debt nexus's `collectExtensions` stops on any refused entry, so this reads entries before it; it goes once nexus keeps the readable ones
/**
 * What the package `source` contributes to the instruction slot, without each
 * entry stating a `kind` this metalbrain does not know, a finding naming each.
 */
export function leaveOutUnknownEntries(
  contribution: Contribution<EntryShape>,
  source: string,
): {
  readonly contribution: Contribution<EntryShape>;
  readonly leftOut: readonly EntryShape[];
  readonly findings: readonly ContributionFinding[];
} {
  if (
    isArray(contribution) ||
    !isPlainObject(contribution) ||
    !isArray(contribution.entries) ||
    getBreaking(String(contribution.version)) !==
      getBreaking(instructionVersion)
  ) {
    return {
      contribution,
      leftOut: [],
      findings: [],
    };
  }

  const kept: EntryShape[] = [];
  const leftOut: EntryShape[] = [];
  const findings: ContributionFinding[] = [];

  for (const entry of contribution.entries) {
    const unknown = listUnknownKinds(entry);

    if (unknown.length === 0) {
      kept.push(entry);

      continue;
    }

    const kind = "kind" in entry ? String(entry.kind) : "instruction";
    const kinds = unknown.map((name) => `"${name}"`).join(", ");

    leftOut.push(entry);

    findings.push({
      key: `unknown-kind ${source} ${kind}/${entry.name}`,
      source,
      severity: "warning",
      message: `The agent ${kind} "${entry.name}" of ${source} is left out, holding the unknown kind ${kinds}. Update ${metalbrainPackage}.`,
    });
  }

  return {
    contribution: { ...contribution, entries: kept },
    leftOut,
    findings,
  };
}
