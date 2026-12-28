import type { Directory } from "#types";

/**
 * A directory a session created for its trials, as recorded when it did.
 */
export interface ScratchCopy {
  /**
   * Absolute path, free of symbolic links when recorded.
   */
  readonly path: Directory;
  /**
   * What the file system knows the directory by, which no other directory
   * at `path` shares.
   */
  readonly identity: {
    readonly device: string;
    readonly inode: string;
    readonly born: string;
  };
  readonly session: string;
  readonly created: string;
  /**
   * Why it was made outside the agent's scratchpad, when it was.
   */
  readonly outside?: string | undefined;
}
