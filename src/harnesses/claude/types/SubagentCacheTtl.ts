import type { subagentCacheTtls } from "#harnesses/claude/constants";

/**
 * Prompt cache lifetime a subagent's calls write at.
 */
export type SubagentCacheTtl = (typeof subagentCacheTtls)[number];
