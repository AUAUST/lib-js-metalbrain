import type { HostFunctions } from "#metalbrain/config/ports";

/**
 * What the program hosting metalbrain states: its answers, `false` for each one
 * it chooses not to give.
 */
export type HostInput = {
  readonly [Name in keyof HostFunctions]: HostFunctions[Name] | false;
} & {
  /**
   * The package giving the answers, to update for each one missing; without
   * it, none is reported.
   */
  readonly package?: string;
};
