import type { AnswerSpan } from "#hooks/types/AnswerSpan.ts";
import type { HookPart } from "#hooks/types/HookPart.ts";
import type { HookUsage } from "#hooks/types/HookUsage.ts";

/**
 * Where a hook call's time went, in milliseconds.
 */
export interface HookTimes extends HookUsage {
  /**
   * From Node's start.
   */
  readonly total: number;
  /**
   * The machine's load over the last minute, per processor: past 1,
   * processes wait.
   */
  readonly load: number;
  /**
   * Adding up to `total`, each moment counted once.
   */
  readonly parts: Readonly<Record<HookPart, number>>;
  /**
   * Each command and request waited for, some possibly at the same time.
   */
  readonly externals: readonly {
    readonly name: string;
    readonly duration: number;
  }[];
  /**
   * What each answer took of it, in the order they ran, left out when none ran.
   */
  readonly answers?: readonly (Pick<AnswerSpan, "name" | "owner" | "outcome"> &
    Pick<HookTimes, "total" | "parts">)[];
}
