import { ensureGithubSnapshot } from "#tools/github";
import { backlogFallbackHint } from "#tools/planning/drafts/constants";
import type { DraftsContext } from "#tools/planning/drafts/types";
import type { PlanningHost } from "#tools/planning/host";

export async function resolveDraftsContext(
  host: PlanningHost,
): Promise<DraftsContext> {
  const {
    git,
    repositoryOption,
    wordCaps,
    workspace,
    options: { contract: contractNames, repositories },
  } = host;

  const snapshot = await ensureGithubSnapshot(host);

  const [
    repository,
    registry,
  ] = await Promise.all([git.readRepository(workspace.root), repositories()]);

  return {
    snapshot,
    contractNames,
    wordCaps,
    repository,
    registry,
    repositoryOption,
    unresolvedHint: backlogFallbackHint,
  };
}
