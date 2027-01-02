import { entries, keys } from "@auaust/toolkit/object";

import type { RecordKind } from "#tools/records/store/types";

/**
 * Why `event` closes no `kind` entry, naming each event that does with its
 * meaning; `undefined` when it does, or for no event when the kind names none.
 */
export function explainClosingRefusal(
  { name, closing }: RecordKind,
  event: string | undefined,
): string | undefined {
  if (closing === undefined) {
    return event === undefined
      ? undefined
      : `The ${name} entries close on no named event: leave out --event`;
  }

  if (event !== undefined && keys(closing).includes(event)) {
    return;
  }

  const events = entries(closing).map(([key, meaning]) => {
    return `\`${key}\`, ${meaning}`;
  });

  return `The ${name} entries close only on a named event${event === undefined ? "" : `, not \`${event}\``}: pass \`pnpm metalbrain ${name} close\` --event with one of ${events.join("; ")}`;
}
