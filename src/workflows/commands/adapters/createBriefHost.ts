import type { BriefHost } from "#tools/planning/agents";
import type { Directory } from "#types";
import type { ProjectSource } from "#workflows/commands/ports";

/**
 * What checking a brief sent to the checkout at `root` reads, by the
 * options of `source`.
 */
export function createBriefHost(
  source: ProjectSource,
  root: Directory,
): BriefHost {
  return {
    async loadInstructions() {
      const {
        loadInstructionRegistry,
      } = await import("#workflows/commands/operations/loadInstructionRegistry.ts");

      return loadInstructionRegistry(source);
    },
    async loadReferences() {
      const [
        { createProjectRepositoryReader },
        { createReferenceContext },
      ] = await Promise.all([
        import("#workflows/commands/adapters/createProjectRepositoryReader.ts"),
        import("#workflows/commands/operations/createReferenceContext.ts"),
      ]);

      return createReferenceContext(
        createProjectRepositoryReader(source),
        root,
        () => {
          return source.loadGithub();
        },
      );
    },
    async loadPlanning() {
      const {
        loadPlanningHost,
      } = await import("#workflows/commands/operations/loadPlanningHost.ts");

      return loadPlanningHost(source);
    },
    async loadCheckouts() {
      const {
        loadIssueCheckouts,
      } = await import("#workflows/commands/operations/loadIssueCheckouts.ts");

      return loadIssueCheckouts(source, root);
    },
  };
}
