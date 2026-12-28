import type { SubagentCacheTtl } from "#metalbrain/claude";
import type { ResolvedAgents } from "#metalbrain/runtimes";
import type { Globs } from "#types";

/**
 * The options on agents a project's config states, their defaults applied.
 */
export interface SourceAgents extends ResolvedAgents {
  /**
   * Whether the Claude Code settings are kept, `undefined` when unset and
   * `false` to leave them alone.
   */
  readonly claudeSettings: boolean | undefined;
  /**
   * The permission rules added to the Claude Code settings.
   */
  readonly claudePermissions: { readonly deny: readonly string[] };
  /**
   * Every file kept local to a checkout beside what Git ignores, in
   * .gitignore syntax.
   */
  readonly localFiles: Globs;
  /**
   * The names, without `@`, of the directives other tools own in
   * instruction files.
   */
  readonly foreignDirectives: readonly string[];
  /**
   * The prompt cache lifetime written to the Claude Code settings.
   */
  readonly subagentCacheTtl: SubagentCacheTtl;
}
