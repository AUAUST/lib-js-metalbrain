import type { SetupChoice } from "#metalbrain/hosting/types/SetupChoice.ts";

/**
 * A part of its setup a project lacks and can install now.
 */
export interface MissingSetup {
  /**
   * The name `installSetup` takes.
   */
  readonly part: string;
  /**
   * What installing it does, as a user is asked.
   */
  readonly title: string;
  /**
   * Whether it is installed unless the user states otherwise.
   */
  readonly isDefault: boolean;
  /**
   * What it can install, for the user to select; missing when it installs
   * as a whole.
   */
  readonly choices?: readonly SetupChoice[];
}
