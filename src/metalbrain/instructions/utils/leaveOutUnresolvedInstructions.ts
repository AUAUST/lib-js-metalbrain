import { builtInInstructions } from "#metalbrain/instructions/builtins";
import { listUnknownNames } from "#metalbrain/instructions/utils/listUnknownNames.ts";
import type {
  ContributedInstruction,
  ContributionFinding,
  PublishedDocument,
} from "#metalbrain/instructions/types";
import type { FragmentSources } from "#metalbrain/profile";

/**
 * The `contributions` without each definition naming a fact, document or extension
 * unknown to the project, a finding naming each one it would apply. One left out
 * may hold an agent another names, which is then left out too.
 */
export function leaveOutUnresolvedInstructions(
  contributions: readonly ContributedInstruction[],
  {
    declared,
    published,
  }: {
    readonly declared: FragmentSources["declared"];
    readonly published: readonly PublishedDocument[];
  },
): {
  readonly contributions: readonly ContributedInstruction[];
  /**
   * The roots of the packages each left out comes from.
   */
  readonly partial: ReadonlySet<URL["href"]>;
  readonly findings: readonly ContributionFinding[];
} {
  const partial = new Set<string>();
  const findings: ContributionFinding[] = [];

  function settle(
    kept: readonly ContributedInstruction[],
  ): readonly ContributedInstruction[] {
    const agents = new Set(
      [...builtInInstructions, ...kept.map(({ entry }) => entry)]
        .filter(({ kind }) => kind === "agent")
        .map(({ name }) => name),
    );

    const resolved = kept.filter((contribution) => {
      const { entry, definition, origin, active = true } = contribution;

      const unknown = definition === undefined
        ? []
        : listUnknownNames(definition, {
            declared,
            published,
            agents,
          });

      if (unknown.length === 0) {
        return true;
      }

      partial.add(origin.href);

      if (active) {
        const source = contribution.package ?? origin.href;
        const names = unknown.map(({ name }) => name).join(", ");

        const remedies = new Set(unknown.map(({ remedy }) => remedy));

        findings.push({
          key: `unknown-name ${source} ${entry.kind}/${entry.name}`,
          source,
          severity: "warning",
          message: `The agent ${entry.kind} "${entry.name}" of ${source} is left out, naming the unknown ${names}. ${[...remedies].join(" ")}`,
        });
      }

      return false;
    });

    return resolved.length === kept.length ? kept : settle(resolved);
  }

  return {
    contributions: settle(contributions),
    partial,
    findings,
  };
}
