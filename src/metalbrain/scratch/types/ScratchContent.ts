import type { Directory } from "#types";

/**
 * What a scratch copy holds.
 */
export interface ScratchContent {
  readonly entries: number;
  /**
   * Bytes its files take on disk, a file with several hard links counted whole.
   */
  readonly bytes: number;
  /**
   * The directories holding a `.git` entry, with whether it is a file naming a
   * repository kept elsewhere.
   */
  readonly checkouts: readonly {
    readonly path: Directory;
    readonly linked: boolean;
  }[];
  /**
   * The Git repositories themselves, bare ones included.
   */
  readonly repositories: readonly Directory[];
  /**
   * The directories of another device, where a volume is mounted.
   */
  readonly mounts: readonly Directory[];
}
