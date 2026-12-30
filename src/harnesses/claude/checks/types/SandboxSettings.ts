/**
 * What Claude Code's settings state of its Bash sandbox while it is on.
 */
export interface SandboxSettings {
  /**
   * The patterns of the commands running outside it.
   */
  readonly excludedCommands: readonly string[];
  /**
   * Whether they open the directories of signing keys to the commands inside it.
   */
  readonly opensKeys: boolean;
}
