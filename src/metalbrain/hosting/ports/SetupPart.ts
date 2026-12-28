import type { MissingSetup } from "#metalbrain/hosting/types";

/**
 * A part of the setup of the project it was created for, which prefers an agent.
 */
export interface SetupPart {
  readonly name: string;
  /**
   * What the project lacks of it, or `undefined` when it lacks nothing or what
   * the part needs does not exist yet.
   */
  findMissing(): Promise<Omit<MissingSetup, "part"> | undefined>;
  /**
   * Stages what `findMissing` found, only `choices` where it offers some.
   */
  install(choices: readonly string[]): Promise<void>;
}
