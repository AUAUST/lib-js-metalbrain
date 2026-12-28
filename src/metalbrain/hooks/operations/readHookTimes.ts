import { availableParallelism, loadavg } from "node:os";

import { hookMeasurePrefix } from "#metalbrain/hooks/constants";
import { attributeHookTime } from "#metalbrain/hooks/utils/attributeHookTime.ts";
import type { HookSpan, HookTimes } from "#metalbrain/hooks/types";

function readSpans(): readonly HookSpan[] {
  return performance
    .getEntriesByType("measure")
    .filter(({ name }) => name.startsWith(hookMeasurePrefix))
    .map(({ name, startTime: start, duration }) => {
      const label = name.slice(hookMeasurePrefix.length);

      const span = { start, end: start + duration };

      return label === "config" || label === "host"
        ? { ...span, part: label }
        : {
            ...span,
            part: "external",
            name: label.replace("external:", ""),
          };
    });
}

/**
 * Where this process's time went since Node started.
 */
export function readHookTimes(): HookTimes {
  const total = performance.now();

  const { user, system } = process.cpuUsage();

  const { idle } = performance.eventLoopUtilization();

  const spans = readSpans();

  const { node, metalbrain, config, host, external } = attributeHookTime(
    [
      ...spans,
      {
        part: "node",
        start: 0,
        end: performance.nodeTiming.bootstrapComplete,
      },
    ],
    total,
  );

  return {
    total: Math.round(total),
    cpu: Math.round((user + system) / 1000),
    idle: Math.round(idle),
    load: Number(((loadavg()[0] ?? 0) / availableParallelism()).toFixed(2)),
    parts: {
      node: Math.round(node),
      metalbrain: Math.round(metalbrain),
      config: Math.round(config),
      host: Math.round(host),
      external: Math.round(external),
    },
    externals: spans.flatMap(({ name, start, end }) => {
      return name === undefined
        ? []
        : { name, duration: Math.round(end - start) };
    }),
  };
}
