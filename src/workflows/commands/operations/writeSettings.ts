import { deduplicate } from "@auaust/toolkit/array";

import { writeClaudeSettings } from "#harnesses/claude";
import {
  claudeSettingsFile,
  settingsIndentation,
} from "#harnesses/claude/constants";
import {
  hookRoots,
  pnpmLockFile,
  pnpmStorePaths,
} from "#workflows/commands/constants";
import { loadHookConditions } from "#workflows/commands/operations/loadHookConditions.ts";
import { loadWorkspace } from "#workflows/commands/operations/loadWorkspace.ts";
import type { ProjectSource } from "#workflows/commands/ports";

/**
 * Stages Claude Code's settings in `source`'s project, keeping the entries it
 * does not own. Stages nothing unless `claude` is preferred and `claudeSettings`
 * is not `false`; with the option unset, creates the file only when `create` is
 * set or attribution is disabled.
 */
export async function writeSettings(
  source: ProjectSource,
  {
    create = false,
  }: {
    /**
     * Creates the settings when they are missing.
     */
    create?: boolean;
  } = {},
): Promise<void> {
  const {
    preferred = [],
    claudeSettings,
    claudePermissions,
    claudeSandbox,
    claudeLocalPorts,
    claudeSites,
    claudePackageStore,
    claudeBash,
    attribution,
    subagentCacheTtl,
  } = await source.loadAgents();

  if (!preferred.includes("claude") || claudeSettings === false) {
    return;
  }

  if (
    claudeSettings !== true &&
    !create &&
    attribution !== false &&
    !(await source.filesystem.exists(claudeSettingsFile))
  ) {
    return;
  }

  await writeClaudeSettings(await loadWorkspace(source), {
    permissions: claudePermissions,
    sandbox: claudeSandbox,
    localPorts: claudeLocalPorts,
    sites: deduplicate([
      ...(claudeSandbox && claudeSites.contributed
        ? await source.loadSites()
        : []),
      ...claudeSites.hosts,
    ]),
    writablePaths: (
      claudePackageStore && (await source.filesystem.exists(pnpmLockFile))
    )
      ? pnpmStorePaths
      : [],
    bash: claudeBash,
    roots: hookRoots,
    conditions: await loadHookConditions(source),
    indentation: settingsIndentation,
    subagentCacheTtl,
    attribution,
  });
}
