import type { HookContext, HookReply } from "#hooks";

/**
 * Code a hook event runs on the runtime's raw hook `payload`, `context.root`
 * being the main worktree's counterpart of the project the hook runs in. The
 * hook renders the reply it returns in the runtime's output format.
 */
export type HostCheck = (
  payload: unknown,
  context: HookContext,
) => Promise<HookReply | undefined>;
