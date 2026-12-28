import { loadInstructionRegistry } from "#workflows/commands/operations/loadInstructionRegistry.ts";
import type { ClaudeProject } from "#harnesses/claude";
import type { ProjectSource } from "#workflows/commands/ports";

/**
 * What the Claude Code hook checks read of `source`'s project.
 */
export function createClaudeProject(source: ProjectSource): ClaudeProject {
  const { root } = source;

  return {
    root,
    async loadOutputLimit() {
      const { outputLimit } = await source.loadAgents();

      return outputLimit;
    },
    async loadInstructions() {
      return loadInstructionRegistry(source);
    },
  };
}
