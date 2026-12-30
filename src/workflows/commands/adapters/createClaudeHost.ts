import { findCheckout, resolveMainWorktree } from "#tools/git";
import type { ClaudeHost } from "#harnesses/claude";
import type { SourceProvider } from "#workflows/commands/ports";

/**
 * Metalbrain's answers to its Claude Code hook checks, in the projects the
 * provider `loadProvider` answers finds, each loading its code when called.
 */
export function createClaudeHost(
  loadProvider: () => Promise<SourceProvider>,
): ClaudeHost {
  return {
    async loadAnswers() {
      const {
        createHookAnswers,
      } = await import("#workflows/commands/adapters/createHookAnswers.ts");

      return createHookAnswers(loadProvider);
    },
    findCheckout,
    resolveMainWorktree,
    async stampChanges(checkout) {
      const {
        stampChanges,
      } = await import("#workflows/commands/operations/stampChanges.ts");

      return stampChanges(checkout);
    },
    async signsCommits(directory) {
      const {
        signsCommits,
      } = await import("#workflows/commands/operations/signsCommits.ts");

      return signsCommits(directory);
    },
    async loadReferences(root) {
      const [{ createReferenceContext }, provider] = await Promise.all([
        import("#workflows/commands/operations/createReferenceContext.ts"),
        loadProvider(),
      ]);

      return createReferenceContext(provider, root, async () => {
        const source = await provider.load(root);

        return source.loadGithub();
      });
    },
    async loadBacklogEntryCheck() {
      const { isBacklogEntryId } = await import("#tools/records/backlog");

      return isBacklogEntryId;
    },
    async loadProject(directory) {
      const provider = await loadProvider();

      const [source, { createClaudeProject }] = await Promise.all([
        provider.load(directory),
        import("#workflows/commands/adapters/createClaudeProject.ts"),
      ]);

      return createClaudeProject(source);
    },
  };
}
