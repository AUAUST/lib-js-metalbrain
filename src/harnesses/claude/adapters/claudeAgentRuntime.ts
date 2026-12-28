import { checkClaudeSettings } from "#harnesses/claude/adapters/checkClaudeSettings.ts";
import { claudeFrontmatter } from "#harnesses/claude/adapters/claudeFrontmatter.ts";
import { dispatchClaudeAgent } from "#harnesses/claude/adapters/dispatchClaudeAgent.ts";
import { listClaudeFiles } from "#harnesses/claude/adapters/listClaudeFiles.ts";
import { claudeRuntime } from "#harnesses/claude/constants";
import type { AgentRuntime } from "#runtimes";

function toLoader<Part>(part: Part) {
  return {
    load(): Promise<Part> {
      return Promise.resolve(part);
    },
  };
}

/**
 * The `claude` runtime with every part metalbrain implements for it.
 */
export const claudeAgentRuntime: AgentRuntime = {
  ...claudeRuntime,
  frontmatter: toLoader(claudeFrontmatter),
  files: toLoader(listClaudeFiles),
  settings: toLoader(checkClaudeSettings),
  dispatcher: toLoader(dispatchClaudeAgent),
};
