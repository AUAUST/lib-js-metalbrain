import type { HookPart, HookSpan } from "#metalbrain/hooks/types";

const precedence = ["external", "host", "config", "node"] as const;

/**
 * Splits `total` between the parts, a moment several spans cover going to the
 * innermost part and one none covers to metalbrain.
 */
export function attributeHookTime(
  spans: readonly HookSpan[],
  total: number,
): Record<HookPart, number> {
  const parts = {
    node: 0,
    metalbrain: 0,
    config: 0,
    host: 0,
    external: 0,
  };

  const bounds = [0, total, ...spans.flatMap(({ start, end }) => [start, end])]
    .filter((bound) => {
      return bound >= 0 && bound <= total;
    })
    .toSorted((left, right) => left - right);

  for (const [index, end] of bounds.entries()) {
    const start = bounds[index - 1] ?? 0;

    const covering = spans.filter((span) => {
      return span.start <= start && span.end >= end;
    });

    const part = precedence.find((candidate) => {
      return covering.some((span) => span.part === candidate);
    });

    parts[part ?? "metalbrain"] += end - start;
  }

  return parts;
}
