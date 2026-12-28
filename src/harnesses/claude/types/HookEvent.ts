import type { hookEvents } from "#harnesses/claude/constants";

/**
 * Agent runtime event a hook runs on.
 */
export type HookEvent = (typeof hookEvents)[number];
