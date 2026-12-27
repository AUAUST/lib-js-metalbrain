import type { Finding } from "@auaust/nexus/options";

import type { HostFunctions } from "#metalbrain/config/ports";
import type { MetalbrainOptions } from "#metalbrain/config/types";
import type { Directory, File } from "#types";

/**
 * Metalbrain's config as its file states it, each part calling the functions
 * computing its own options alone, once.
 */
export interface MetalbrainConfig {
  /**
   * Absolute path of the directory holding the config.
   */
  readonly root: Directory;
  /**
   * Absolute path of the config's file.
   */
  readonly file: File;
  /**
   * Checks every option the file states, computing them all.
   *
   * @throws {Error} One is invalid or unknown.
   */
  validate(): Promise<void>;
  /**
   * What the options loaded so far state that is accepted though their author
   * may have to act on it, each once.
   */
  findings(): readonly Finding[];
  /**
   * The options on agents, all but `github`, `extensions` and `host`.
   *
   * @throws {Error} One of them is invalid.
   */
  loadAgents(): Promise<
    Omit<MetalbrainOptions, "github" | "extensions" | "host">
  >;
  /**
   * The options on GitHub.
   *
   * @throws {Error} One of them is invalid.
   */
  loadGithub(): Promise<MetalbrainOptions["github"]>;
  /**
   * The packages the project lists and what it takes of each, loading none.
   *
   * @throws {Error} The option is malformed.
   */
  loadExtensions(): Promise<MetalbrainOptions["extensions"]>;
  /**
   * The answers the file gives in the host's place, calling no function; those
   * metalbrain does not know are left out.
   *
   * @throws {Error} One of them is neither a function nor `false`.
   */
  loadHost(): Promise<HostFunctions>;
}
