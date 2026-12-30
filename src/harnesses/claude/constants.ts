import { metalbrainHook, metalbrainProgram } from "#runtimes/constants";
import type { JsonIndentation } from "#foundation/json";
import type { HookDefinition } from "#harnesses/claude/types";
import type { HookEvents } from "#hooks";
import type { AgentRuntime } from "#runtimes/ports";
import type { Directory, File } from "#types";

/**
 * Set in the shells Claude Code starts, telling its commands an agent runs them.
 */
export const claudeShellVariable = "CLAUDECODE";

/**
 * Claude Code events metalbrain hooks into.
 */
export const hookEvents = [
  "PreToolUse",
  "PostToolUse",
  "Stop",
  "SubagentStart",
  "SubagentStop",
] as const;

/**
 * Speed Claude Code records for fast mode, and the price tier named for such a
 * call no model fact prices.
 */
export const fastTier = "fast";

/**
 * Claude Code's instructions entry, at the project root.
 */
export const claudeFile = "CLAUDE.md" satisfies File;

/**
 * Project settings sync writes Claude Code's hooks and permissions into.
 */
export const claudeSettingsFile = ".claude/settings.json" satisfies File;

/**
 * Settings a user keeps for one project, over the project's own.
 */
export const claudeLocalSettingsFile = ".claude/settings.local.json" satisfies File;

/**
 * Command running Claude Code headless for dispatched agents.
 */
export const claudeBinary = "claude";

/**
 * Holds the current Claude Code session's ID, the default session for agent stats.
 */
export const claudeSessionVariable = "CLAUDE_CODE_SESSION_ID";

/**
 * The shell Claude Code runs agents' commands in, by the variable a user or the
 * settings set, and the value sync writes: a name found on `PATH`, as machines
 * sharing the settings hold it at different paths.
 */
export const claudeShell = {
  variable: "CLAUDE_CODE_SHELL",
  value: "bash",
} as const;

// @debt the kept names guess which `CLAUDE` variables a user configures, as Claude Code documents no split from those it sets for its own session and the processes it starts
/**
 * Claude Code variables a headless run drops: those under `prefix`, but the
 * `kept` ones a user configures.
 */
export const claudeVariables = {
  prefix: "CLAUDE",
  kept: [
    "CLAUDE_CONFIG_DIR",
    "CLAUDE_CODE_OAUTH_TOKEN",
    "CLAUDE_CODE_SHELL",
    "CLAUDE_CODE_USE_BEDROCK",
    "CLAUDE_CODE_USE_VERTEX",
    "CLAUDE_CODE_USE_FOUNDRY",
  ],
} as const;

/**
 * Command fragments identifying hooks sync wrote, so it removes those it no
 * longer produces and keeps the user's own.
 */
export const claudeHookMarkers = [`${metalbrainProgram} hook claude `] as const;

/**
 * Hooks sync writes into Claude Code's settings, each running a metalbrain hook
 * command, given the `condition` deciding whether its check applies.
 */
export const claudeHooks = [
  {
    event: "PreToolUse",
    matcher: "Bash|Agent|Task|SendMessage",
    args: "hook claude PreToolUse guardToolUse",
    condition: ["command", "dispatch"],
    program: metalbrainHook,
  },
  {
    event: "PostToolUse",
    matcher: "Bash",
    args: "hook claude PostToolUse limitOutput",
    condition: "outputLimit",
    program: metalbrainHook,
  },
  {
    event: "PostToolUse",
    matcher: "Edit|MultiEdit|Write",
    args: "hook claude PostToolUse lintEdit",
    condition: ["edit"],
    program: metalbrainHook,
  },
  {
    event: "SubagentStart",
    matcher: "*",
    args: "hook claude SubagentStart",
    async: true,
    program: metalbrainHook,
  },
  {
    event: "Stop",
    matcher: "*",
    args: "hook claude Stop",
    async: true,
    program: metalbrainHook,
  },
  {
    event: "SubagentStop",
    matcher: "*",
    args: "hook claude SubagentStop",
    async: true,
    program: metalbrainHook,
  },
  {
    event: "PreToolUse",
    matcher: "*",
    args: "hook claude PreToolUse",
    async: true,
    program: metalbrainHook,
  },
  {
    event: "PostToolUse",
    matcher: "*",
    args: "hook claude PostToolUse",
    async: true,
    program: metalbrainHook,
  },
] as const satisfies readonly (HookDefinition & {
  readonly condition?: "outputLimit" | readonly (keyof HookEvents)[];
})[];

/**
 * Stop hook of an agent whose definition sets `gate`, checking its work
 * before it stops.
 */
export const claudeStopHook = {
  args: "hook claude Stop gateStop",
  program: metalbrainHook,
} as const;

/**
 * Opening of an agent's PreToolUse hook command, followed by its default
 * thoroughness level.
 */
export const claudeThoroughnessHookArgs = "hook claude thoroughness --level";

/**
 * Claude Code's attribution settings, emptied so commits and pull requests
 * credit no tool.
 */
export const claudeHiddenAttribution = {
  commit: "",
  pr: "",
  sessionUrl: false,
} as const;

/**
 * Claude Code's Bash sandbox settings, confining the commands agents run to the
 * project, but the `excludedCommands` that need credentials it hides, Claude
 * Code's own files or the GitHub API.
 */
export const claudeSandbox = {
  enabled: true,
  excludedCommands: [
    "git commit *",
    "gh *",
    "pnpm metalbrain sync *",
    "pnpm metalbrain github *",
    "pnpm metalbrain planning issue *",
    "pnpm metalbrain agents dispatch *",
  ],
} as const;

/**
 * Claude Code's scoped rule files, loaded with `CLAUDE.md` at startup.
 */
export const claudeRulesGlob = ".claude/rules/**/*.md";

/**
 * Where sync writes Claude Code's skills, one directory each.
 */
export const claudeSkillsDir = ".claude/skills" satisfies Directory;

/**
 * Where sync writes Claude Code's agent files.
 */
export const claudeAgentsDir = ".claude/agents" satisfies Directory;

/**
 * Frontmatter keys Claude Code reads in a skill, in written order.
 */
export const claudeSkillFrontmatterKeys = [
  "name",
  "description",
  "disable-model-invocation",
] as const;

/**
 * Frontmatter keys Claude Code reads in an agent file, in written order.
 */
export const claudeAgentFrontmatterKeys = [
  "name",
  "description",
  "model",
  "effort",
  "tools",
  "disallowedTools",
  "hooks",
] as const;

/**
 * The data of the `claude` runtime a host contributes to its `agents.runtimes`
 * slot, with a loader for each part the adapters implement.
 */
export const claudeRuntime = {
  name: "claude",
  title: "Claude",
  instructions: claudeFile,
  skills: claudeSkillsDir,
  agents: claudeAgentsDir,
  variables: {
    shell: claudeShellVariable,
    session: claudeSessionVariable,
    headless: claudeVariables,
  },
} as const satisfies AgentRuntime;

/**
 * Prompt cache lifetimes a subagent's runs may write at.
 */
export const subagentCacheTtls = ["5m", "1h"] as const;

/**
 * Prompt cache lifetime of a subagent's runs when the config sets none.
 */
export const defaultSubagentCacheTtl = "5m" as const;

/**
 * Indentation of the values written to Claude Code's settings, before the
 * project's formatter prints them.
 */
export const settingsIndentation = {
  insertSpaces: true,
  tabSize: 2,
} as const satisfies JsonIndentation;

declare global {
  namespace Metalbrain {
    interface AgentRuntimes {
      claude: true;
    }
  }
}
