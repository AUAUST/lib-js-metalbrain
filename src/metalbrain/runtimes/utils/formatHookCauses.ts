import { formatMarkdownTable } from "#foundation/markdown";
import { findHookCause, type HookCall } from "#metalbrain/hooks";

/**
 * A table of the milliseconds `calls` took by hook and cause, the slowest first.
 */
export function formatHookCauses(calls: readonly HookCall[]): string {
  const groups = Map.groupBy(calls, (call) => {
    const hook = [call.event, call.check].filter(Boolean).join(" ");

    return `${hook}\n${findHookCause(call).name}`;
  });

  const rows = [...groups]
    .map(([key, members]) => {
      const totals = members
        .map(({ total }) => total)
        .toSorted((left, right) => left - right);

      return {
        key,
        calls: totals.length,
        median: totals[Math.floor(totals.length / 2)] ?? 0,
        slowest: totals.at(-1) ?? 0,
      };
    })
    .toSorted((left, right) => right.slowest - left.slowest);

  return formatMarkdownTable(
    ["Hook", "Cause", "Calls", "Median", "Slowest"],
    rows.map((row) => {
      return [
        ...row.key.split("\n"),
        String(row.calls),
        String(row.median),
        String(row.slowest),
      ];
    }),
  );
}
