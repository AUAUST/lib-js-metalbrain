import { attributeHookTime } from "#metalbrain/hooks/utils/attributeHookTime.ts";
import { sumAnswerTimes } from "#metalbrain/hooks/utils/sumAnswerTimes.ts";
import type { HookTimes, HookTrace } from "#metalbrain/hooks/types";

/**
 * Where the time of the hook call `trace` measures went, in whole milliseconds.
 */
export function sumHookTimes({
  total,
  cpu,
  idle,
  load,
  spans,
  answers = [],
}: HookTrace): HookTimes {
  const {
    node,
    metalbrain,
    config,
    host,
    external,
  } = attributeHookTime(spans, total);

  return {
    total: Math.round(total),
    cpu: Math.round(cpu),
    idle: Math.round(idle),
    load: Number(load.toFixed(2)),
    parts: {
      node: Math.round(node),
      metalbrain: Math.round(metalbrain),
      config: Math.round(config),
      host: Math.round(host),
      external: Math.round(external),
    },
    externals: spans.flatMap((span) => {
      return span.part === "external"
        ? { name: span.name, duration: Math.round(span.end - span.start) }
        : [];
    }),
    ...(answers.length === 0
      ? {}
      : { answers: sumAnswerTimes(answers, spans) }),
  };
}
