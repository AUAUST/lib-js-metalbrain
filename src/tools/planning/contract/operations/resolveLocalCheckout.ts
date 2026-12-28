import type { IssueCheckout } from "#tools/planning/contract/types";
import type { GitReader } from "#tools/planning/host";
import type { Directory } from "#types";

export async function resolveLocalCheckout(
  git: GitReader,
  root: Directory,
): Promise<IssueCheckout | undefined> {
  const [
    repository,
    isCheckout,
  ] = await Promise.all([git.readRepository(root), git.isCheckout(root)]);

  if (repository === undefined || !isCheckout) {
    return;
  }

  return {
    repository,
    root,
    ref: "HEAD",
    listCommits: () => git.listIssueCommits(root, "HEAD"),
  };
}
