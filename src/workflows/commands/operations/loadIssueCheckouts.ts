import { resolveIssueCheckouts } from "#tools/planning/contract";
import { loadPlanningHost } from "#workflows/commands/operations/loadPlanningHost.ts";
import type { Directory } from "#types";
import type { ProjectSource } from "#workflows/commands/ports";

/**
 * The checkouts whose commits count for issues: the one at `root`, those linked
 * to it and those `named`, as `<repo>=<directory>[@<ref>]`.
 */
export async function loadIssueCheckouts(
  source: ProjectSource,
  root: Directory,
  named: readonly string[] = [],
) {
  const [
    {
      git,
      options: { repositories },
    },
    linked = {},
  ] = await Promise.all([loadPlanningHost(source), source.host.listLinkedCheckouts?.(root)]);

  return resolveIssueCheckouts(
    {
      git,
      root,
      repositories,
      linked,
    },
    named,
  );
}
