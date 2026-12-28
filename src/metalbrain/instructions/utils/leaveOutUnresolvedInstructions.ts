import { builtInInstructions } from "#metalbrain/instructions/builtins";
import { listUnknownNames } from "#metalbrain/instructions/utils/listUnknownNames.ts";
import { listUnreadPaths } from "#metalbrain/instructions/utils/listUnreadPaths.ts";
import type {
  ContributedInstruction,
  ContributionFinding,
  PublishedDocument,
  UnreadContribution,
} from "#metalbrain/instructions/types";
import type { FragmentSources } from "#metalbrain/profile";

/**
 * The `contributions` without each definition naming what the project does not
 * know: `unread` when applied, unless it misses only unlisted packages.
 */
export function leaveOutUnresolvedInstructions(
  contributions: readonly ContributedInstruction[],
  {
    declared,
    published,
    unread: given = [],
  }: {
    readonly declared: FragmentSources["declared"];
    readonly published: readonly PublishedDocument[];
    /**
     * What was left out before.
     */
    readonly unread?: readonly UnreadContribution[];
  },
): {
  readonly contributions: readonly ContributedInstruction[];
  /**
   * The roots of the packages each left out comes from.
   */
  readonly partial: ReadonlySet<URL["href"]>;
  readonly findings: readonly ContributionFinding[];
  readonly unread: readonly UnreadContribution[];
} {
  const partial = new Set<string>();
  const findings: ContributionFinding[] = [];
  const unread: UnreadContribution[] = [];

  const unreadPackages = new Set(
    given
      .filter(({ paths }) => paths === undefined)
      .map(({ package: name }) => name),
  );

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
            unread: unreadPackages,
          });

      if (unknown.length === 0) {
        return true;
      }

      partial.add(origin.href);

      if (active) {
        const source = contribution.package ?? origin.href;

        if (unknown.some(({ isUnlisted }) => !isUnlisted)) {
          unread.push({
            package: source,
            paths: listUnreadPaths([entry], []),
          });
        }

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
    unread,
  };
}
