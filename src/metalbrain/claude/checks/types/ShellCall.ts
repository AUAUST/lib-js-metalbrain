import type { Directory, File, Files } from "#types";

/**
 * A shell call of an agent run: the files uncommitted in `checkout` before it
 * while it may still write, those it changed once settled.
 */
export type ShellCall =
  | {
      readonly checkout: Directory;
      /**
       * Whether its command outlives the call, leaving it open until
       * the run stops.
       */
      readonly background: boolean;
      readonly before: Readonly<Record<File, string>>;
    }
  | {
      readonly checkout: Directory;
      readonly changed: Files;
    };
