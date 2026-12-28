import type { HookSpan, HookTrace } from "#metalbrain/hooks/types";

type HostSpan = Extract<HookSpan, { readonly part: "host" }>;

function mergeHostSpans(spans: readonly HookSpan[]): readonly HostSpan[] {
  const merged: HostSpan[] = [];

  const hosted = spans
    .filter((span) => span.part === "host")
    .toSorted((left, right) => left.start - right.start);

  for (const span of hosted) {
    const last = merged.at(-1);

    if (last === undefined || span.start > last.end) {
      merged.push(span);
    } else if (span.end > last.end) {
      merged[merged.length - 1] = {
        ...last,
        end: span.end,
        usage: { start: last.usage.start, end: span.usage.end },
      };
    }
  }

  return merged;
}

/**
 * `trace` as if the host's checks had taken no time, without the commands and
 * requests started during them.
 */
export function omitHostTime(trace: HookTrace): HookTrace {
  const hosted = mergeHostSpans(trace.spans);

  function shift(time: number): number {
    return hosted.reduce((shifted, { start, end }) => {
      return shifted - Math.max(0, Math.min(time, end) - start);
    }, time);
  }

  function subtractUsage(kind: "cpu" | "idle"): number {
    return hosted.reduce((left, { usage }) => {
      return left - (usage.end[kind] - usage.start[kind]);
    }, trace[kind]);
  }

  return {
    ...trace,
    total: shift(trace.total),
    cpu: subtractUsage("cpu"),
    idle: subtractUsage("idle"),
    spans: trace.spans
      .filter((span) => {
        return (
          span.part !== "host" &&
          !(
            span.part === "external" &&
            hosted.some(({ start, end }) => {
              return span.start >= start && span.start < end;
            })
          )
        );
      })
      .map((span) => {
        return {
          ...span,
          start: shift(span.start),
          end: shift(span.end),
        };
      }),
  };
}
