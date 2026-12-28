import type { Directory } from "#types";

/**
 * What every event of an agent's run carries.
 */
export interface HookMoment {
  /**
   * Where the agent works, as its harness states it.
   */
  readonly directory: Directory;
  /**
   * The main worktree's counterpart of the project, holding the run's stats.
   */
  readonly root: Directory;
  readonly run: {
    readonly runtime: string;
    readonly session: string;
    readonly agent: string;
    readonly role?: string;
  };
}
