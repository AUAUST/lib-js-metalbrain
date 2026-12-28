import type { ProjectSource } from "#metalbrain/commands/ports";
import type { HookConditions } from "#metalbrain/runtimes";

/**
 * What `source`'s project states of the calls its hooks check.
 */
export async function loadHookConditions(
  source: ProjectSource,
): Promise<HookConditions> {
  const [
    { outputLimit },
    trapWords,
  ] = await Promise.all([source.loadAgents(), source.loadTrapWords()]);

  return { outputLimit, trapWords };
}
