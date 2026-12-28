import type { HookUsage } from "#metalbrain/hooks/types";

/**
 * What this process has used since it started.
 */
export function readHookUsage(): HookUsage {
  const { user, system } = process.cpuUsage();

  const { idle } = performance.eventLoopUtilization();

  return { cpu: (user + system) / 1000, idle };
}
