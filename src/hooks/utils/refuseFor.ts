import type { HookVerdict } from "#hooks/types";

/**
 * The refusal giving `reason`, none without one.
 */
export function refuseFor(
  reason: string | undefined,
): Extract<HookVerdict, { readonly decision: "deny" }> | undefined {
  return reason === undefined ? undefined : { decision: "deny", reason };
}
