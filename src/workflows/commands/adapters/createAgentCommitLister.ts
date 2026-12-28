import { renderReference } from "#foundation/references";
import { gitReader } from "#tools/planning/host";
import { loadIssueCheckouts } from "#workflows/commands/operations/loadIssueCheckouts.ts";
import type { AgentCommitLister } from "#runtimes";
import type { Directory } from "#types";
import type { ProjectSource } from "#workflows/commands/ports";

/**
 * Lists the commits at `HEAD` of the checkout at `root` and of each one linked
 * to it, an issue reference naming no repository read as its checkout's.
 */
export function createAgentCommitLister(
  root: Directory,
  source: ProjectSource,
): AgentCommitLister {
  return async () => {
    const checkouts = await loadIssueCheckouts(source, root);

    const listed = await Promise.all(
      checkouts.map(async (checkout) => {
        // @debt reads only the history of each checkout's `HEAD`, so a run's commits on a branch not merged into it, such as an agent worktree's, count for no run
        const commits = await gitReader.listIssueCommits(
          checkout.root,
          checkout.ref,
        );

        return commits.map(({ hash, authored, closes, towards }) => {
          function render(issues: typeof closes) {
            return issues.map(({ repository, number }) => {
              return renderReference({
                repository: repository ?? checkout.repository,
                number,
              });
            });
          }

          return {
            hash,
            authored,
            closes: render(closes),
            towards: render(towards),
          };
        });
      }),
    );

    return listed.flat();
  };
}
