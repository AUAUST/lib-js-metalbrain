import { availableParallelism, loadavg } from "node:os";

import { answerMeasure, hookMeasurePrefix } from "#metalbrain/hooks/constants";
import { readHookUsage } from "#metalbrain/hooks/operations/readHookUsage.ts";
import type { AnswerSpan, HookSpan, HookTrace } from "#metalbrain/hooks/types";

type HostUsage = Extract<HookSpan, { readonly part: "host" }>["usage"];

function readSpans(): readonly HookSpan[] {
  return performance
    .getEntries()
    .filter((entry) => entry instanceof PerformanceMeasure)
    .filter(({ name }) => name.startsWith(hookMeasurePrefix))
    .map(({ name, startTime: start, duration, detail }) => {
      const label = name.slice(hookMeasurePrefix.length);

      const span = { start, end: start + duration };

      switch (label) {
        case "config": {
          return { ...span, part: label };
        }

        case "host": {
          return {
            ...span,
            part: label,
            usage: detail as HostUsage,
          };
        }

        default: {
          return {
            ...span,
            part: "external",
            name: label.replace("external:", ""),
          };
        }
      }
    });
}

function readAnswerSpans(): readonly AnswerSpan[] {
  return performance
    .getEntriesByName(answerMeasure)
    .filter((entry) => entry instanceof PerformanceMeasure)
    .map(({ startTime: start, duration, detail }) => {
      return {
        start,
        end: start + duration,
        ...(detail as Pick<AnswerSpan, "name" | "owner" | "outcome">),
      };
    });
}

/**
 * This process's hook call, from Node's start until now.
 */
export function readHookTrace(): HookTrace {
  return {
    total: performance.now(),
    ...readHookUsage(),
    load: (loadavg()[0] ?? 0) / availableParallelism(),
    spans: [
      ...readSpans(),
      {
        part: "node",
        start: 0,
        end: performance.nodeTiming.bootstrapComplete,
      },
    ],
    answers: readAnswerSpans(),
  };
}
