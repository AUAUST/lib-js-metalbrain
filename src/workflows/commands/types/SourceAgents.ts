import type { SubagentCacheTtl } from "#harnesses/claude";
import type { ResolvedAgents } from "#runtimes";
import type { LogDeclaration } from "#tools/records/logs";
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
   * Whether the Claude Code settings turn its Bash sandbox on.
   */
  readonly claudeSandbox: boolean;
  /**
   * Whether that sandbox lets agents' commands open local ports.
   */
  readonly claudeLocalPorts: boolean;
  /**
   * The sites that sandbox lets agents' commands reach: whether those contributed
   * are, and the project's own.
   */
  readonly claudeSites: {
    readonly contributed: boolean;
    readonly hosts: readonly string[];
  };
  /**
   * Whether that sandbox lets agents' commands write pnpm's package store, in
   * a project using pnpm.
   */
  readonly claudePackageStore: boolean;
  /**
   * Whether the Claude Code settings make Bash the shell of agents' commands.
   */
  readonly claudeBash: boolean;
  /**
   * Every file kept local to a checkout beside what Git ignores, in
   * .gitignore syntax.
   */
  readonly localFiles: Globs;
  /**
   * The logs the project declares beside metalbrain's own, none without it.
   */
  readonly logs?: readonly LogDeclaration[];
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
