import type { HookTimes } from "#metalbrain/hooks/types";

const partNames = {
  node: "starting Node",
  metalbrain: "metalbrain itself",
  config: "loading the project's config",
  host: "the host's checks",
} as const;

/**
 * What took most of a hook call's time: a part, a command or request, or the
 * busy machine when a load past its processors kept the call waiting.
 */
export function findHookCause({
  total,
  cpu,
  idle,
  load,
  parts,
  externals,
}: HookTimes): { readonly name: string; readonly duration: number } {
  const stalled = total - cpu - idle;

  if (load > 1 && stalled > total / 2) {
    return { name: "a busy machine", duration: stalled };
  }

  const { external: _external, ...own } = parts;

  const named = Map.groupBy(externals, ({ name }) => name);

  const candidates = [
    ...Object.entries(partNames).map(([part, name]) => {
      return { name, duration: own[part as keyof typeof own] };
    }),
    ...[...named].map(([name, calls]) => {
      const duration = calls.reduce((sum, call) => sum + call.duration, 0);

      return { name, duration: Math.min(duration, parts.external) };
    }),
  ];

  return candidates.reduce((largest, candidate) => {
    return candidate.duration > largest.duration ? candidate : largest;
  });
}
