import type { HookUsage } from "#metalbrain/hooks/types/HookUsage.ts";

/**
 * A stretch of a hook call one part took, in milliseconds since its
 * process started.
 */
export type HookSpan = {
  readonly start: number;
  readonly end: number;
} & (
  | { readonly part: "node" | "config" }
  | {
      readonly part: "host";
      /**
       * The process's usage at each end.
       */
      readonly usage: { readonly start: HookUsage; readonly end: HookUsage };
    }
  | {
      readonly part: "external";
      /**
       * The command or the origin waited for.
       */
      readonly name: string;
    }
);
