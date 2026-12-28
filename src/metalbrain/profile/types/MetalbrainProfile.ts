import type { FragmentSources } from "#metalbrain/profile/types/FragmentSources.ts";
import type { PackageFacts } from "#metalbrain/profile/types/PackageFacts.ts";
import type { WordCaps } from "#metalbrain/profile/types/WordCaps.ts";
import type { Globs } from "#types";

/**
 * The profile instructions render from: the config values agents need and the
 * sources of instruction fragments.
 */
export interface MetalbrainProfile {
  /**
   * What the project does and seeks, `undefined` until it states it.
   */
  readonly compass?: string | undefined;
  /**
   * Where the project states its Compass, as instructions say it.
   */
  readonly compassOption: string;
  /**
   * The command, after `pnpm`, updating the project's instructions.
   */
  readonly syncCommand: string;
  /**
   * Word cap of each kind of agent-written text.
   */
  readonly wordCaps: WordCaps;
  /**
   * Characters of a shell command's output past which agents are asked
   * to bound it.
   */
  readonly outputLimit: number;
  /**
   * The globs of the project's code, `undefined` when nothing states them.
   */
  readonly codeFiles: Globs | undefined;
  /**
   * The GitHub owners whose repositories agents may write to; empty when neither
   * the project nor its repository names one.
   */
  readonly owners: readonly string[];
  /**
   * The facts packages declare, with what the project states of each.
   */
  readonly facts: PackageFacts;
  readonly fragments: FragmentSources;
}
