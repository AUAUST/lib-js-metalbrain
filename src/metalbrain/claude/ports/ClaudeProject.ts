import type { InstructionRegistry } from "#metalbrain/instructions";
import type { Directory } from "#types";

/**
 * What the Claude Code hook checks read of a project, each part loaded only
 * when a check asks for it.
 */
export interface ClaudeProject {
  /**
   * The project's own root, whichever of its directories the hook ran in.
   */
  readonly root: Directory;
  /**
   * The `agents.outputLimit` option.
   */
  loadOutputLimit(): Promise<number>;
  /**
   * The registry stating each agent's thoroughness ceiling.
   */
  loadInstructions(): Promise<InstructionRegistry>;
}
