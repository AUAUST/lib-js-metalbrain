import { formatMarkdownTable } from "#foundation/markdown";
import { findHookCause, type HookCall } from "#metalbrain/hooks";

/**
 * A table of where each hook call's milliseconds went, `waited` telling how long
 * its harness waited for those it knows of.
 */
export function formatHookCalls<
  Call extends HookCall & { readonly agent: string },
>(calls: readonly Call[], waited: ReadonlyMap<Call, number>): string {
  return formatMarkdownTable(
    [
      "Start",
      "Agent",
      "Hook",
      "Tool",
      "Outcome",
      "Total",
      "CPU",
      "Idle",
      "Load",
      "Outside Node",
      "Node",
      "Metalbrain",
      "Config",
      "Host",
      "Commands and requests",
      "Cause",
    ],
    calls.map((call) => {
      const { parts, externals } = call;

      const wait = waited.get(call);

      return [
        call.start,
        call.agent,
        [call.event, call.check].filter(Boolean).join(" "),
        call.tool ?? "",
        call.outcome,
        String(call.total),
        String(call.cpu),
        String(call.idle),
        call.load.toFixed(2),
        wait === undefined
          ? "not measured"
          : String(Math.max(0, wait - call.total)),
        String(parts.node),
        String(parts.metalbrain),
        String(parts.config),
        String(parts.host),
        externals.map(({ name, duration }) => `${name} ${duration}`).join(", "),
        findHookCause(call).name,
      ];
    }),
  );
}
