import { findCheckout, resolveMainWorktree } from "#metalbrain/git";
import type { ClaudeHost } from "#metalbrain/claude";
import type { SourceProvider } from "#metalbrain/commands/ports";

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
      } = await import("#metalbrain/commands/adapters/createHookAnswers.ts");

      return createHookAnswers(loadProvider);
    },
    findCheckout,
    resolveMainWorktree,
    async stampChanges(checkout) {
      const {
        stampChanges,
      } = await import("#metalbrain/commands/operations/stampChanges.ts");

      return stampChanges(checkout);
    },
    async loadReferences(root) {
      const [{ createReferenceContext }, provider] = await Promise.all([
        import("#metalbrain/commands/operations/createReferenceContext.ts"),
        loadProvider(),
      ]);

      return createReferenceContext(provider, root, async () => {
        const source = await provider.load(root);

        return source.loadGithub();
      });
    },
    async loadBacklogEntryCheck() {
      const { isBacklogEntryId } = await import("#metalbrain/backlog");

      return isBacklogEntryId;
    },
    async loadProject(directory) {
      const provider = await loadProvider();

      const [source, { createClaudeProject }] = await Promise.all([
        provider.load(directory),
        import("#metalbrain/commands/adapters/createClaudeProject.ts"),
      ]);

      return createClaudeProject(source);
    },
  };
}
