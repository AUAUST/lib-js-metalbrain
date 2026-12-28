import { mainAgent, statsDirectory } from "#hooks/constants";
import { resolveWithin } from "#project/files";
import type { Directory } from "#types";

/**
 * The directory holding a run's shell calls, one file per tool call ID, under
 * the agent stats of `root`.
 */
export function resolveShellCalls(
  root: Directory,
  { session, agent = mainAgent }: { session: string; agent?: string },
): Directory {
  return resolveWithin(root, statsDirectory, session, `${agent}.shells`);
}
