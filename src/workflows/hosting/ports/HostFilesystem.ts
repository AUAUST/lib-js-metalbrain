/**
 * What metalbrain calls on the filesystem a host hands in, over the files the
 * host has staged. Paths are relative to the project's root, and a read reflects
 * every earlier write and removal.
 */
export interface HostFilesystem {
  /**
   * The file's content; `undefined` when it is missing.
   */
  read(file: string): Promise<string | undefined>;
  /**
   * Whether `read` finds content for the file.
   */
  exists(file: string): Promise<boolean>;
  /**
   * Whether the directory exists; `false` for a file.
   */
  isDirectory(directory: string): Promise<boolean>;
  /**
   * Files and directories matching `patterns`, sorted.
   */
  glob(patterns: string | readonly string[]): Promise<readonly string[]>;
  /**
   * Files in the directory, recursively, sorted; none when it is missing.
   */
  list(directory: string): Promise<readonly string[]>;
  /**
   * Stages the file's content.
   */
  write(file: string, content: string): Promise<void>;
  /**
   * Stages the file's removal; a missing one stays missing.
   */
  remove(file: string): Promise<void>;
  /**
   * The files whose staged state differs from the disk.
   */
  changes(): readonly { readonly file: string }[];
}
