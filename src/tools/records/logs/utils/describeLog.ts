import { isWorkLog } from "#tools/records/logs/utils/isWorkLog.ts";
import type { RecordKind } from "#tools/records/store";

/**
 * One line on a declared log for agents' instructions: its purpose, then where
 * its categories are listed and the events closing an entry, where it has them.
 */
export function describeLog(kind: RecordKind): string {
  const { name, purpose, closing = {} } = kind;

  const events = Object.entries(closing).map(([event, meaning]) => {
    return `\`${event}\` (${meaning})`;
  });

  const parts = [
    `**\`${name}\`**: ${purpose.trim().replaceAll(/\s+/gu, " ").replace(/\.$/u, "")}`,
    ...(isWorkLog(kind)
      ? [`Categories: \`pnpm metalbrain ${name} categories\``]
      : []),
    ...(events.length === 0 ? [] : [`Closed on ${events.join(", ")}`]),
  ];

  return `${parts.join(". ")}.`;
}
