import { isDeepStrictEqual } from "node:util";

import { array, optional, string } from "valibot";

import { entries } from "@auaust/toolkit/object";

import { resolveWithin } from "#foundation/filesystem";
import {
  readJsonValue,
  writeJsonValue,
  type JsonIndentation,
  type JsonValue,
} from "#foundation/json";
import { emptyObjectFile } from "#foundation/json/constants";
import { validate } from "#foundation/validation";
import {
  claudeHiddenAttribution,
  claudeHookMarkers,
  claudeSandbox,
  claudeSettingsFile,
  claudeShell,
} from "#harnesses/claude/constants";
import { syncHooks } from "#harnesses/claude/operations/syncHooks.ts";
import { listClaudeHooks } from "#harnesses/claude/utils/listClaudeHooks.ts";
import type {
  ClaudePermissions,
  SubagentCacheTtl,
} from "#harnesses/claude/types";
import type { Workspace } from "#project/workspace";
import type { HookConditions, HookRoots } from "#runtimes";

/**
 * Writes the value `choose` returns for the current one, leaving the setting as
 * found when it returns nothing.
 */
async function updateSetting(
  { root, filesystem }: Workspace,
  keys: string[],
  indentation: JsonIndentation,
  choose: (
    current: unknown,
  ) => { readonly value: JsonValue | undefined } | undefined,
) {
  const path = resolveWithin(root, claudeSettingsFile);

  const content = (
    (await filesystem.read(claudeSettingsFile)) ?? emptyObjectFile
  );

  const chosen = choose(readJsonValue(content, path, keys));

  if (chosen !== undefined) {
    await filesystem.write(
      claudeSettingsFile,
      writeJsonValue(content, path, keys, chosen.value, indentation),
    );
  }
}

/**
 * Adds to the list at `keys` each entry it lacks, removing none.
 */
async function addListEntries(
  { root, filesystem }: Workspace,
  keys: string[],
  wanted: readonly string[],
  indentation: JsonIndentation,
) {
  const path = resolveWithin(root, claudeSettingsFile);

  let content = (await filesystem.read(claudeSettingsFile)) ?? emptyObjectFile;

  const present = (
    validate(
      optional(array(string())),
      readJsonValue(content, path, keys),
      `${claudeSettingsFile} ${keys.join(".")}`,
    ) ?? []
  );

  for (const entry of wanted) {
    if (!present.includes(entry)) {
      content = writeJsonValue(
        content,
        path,
        [...keys, -1],
        entry,
        indentation,
        { isArrayInsertion: true },
      );
    }
  }

  await filesystem.write(claudeSettingsFile, content);
}

async function syncPermissions(
  workspace: Workspace,
  permissions: ClaudePermissions,
  indentation: JsonIndentation,
) {
  for (const [list, wanted = []] of entries(permissions)) {
    await addListEntries(workspace, ["permissions", list], wanted, indentation);
  }
}

async function addMissingSetting(
  workspace: Workspace,
  keys: string[],
  value: JsonValue,
  indentation: JsonIndentation,
) {
  await updateSetting(workspace, keys, indentation, (current) => {
    return current === undefined ? { value } : undefined;
  });
}

async function syncSandbox(
  workspace: Workspace,
  {
    localPorts,
    sites,
    writablePaths,
    indentation,
  }: {
    readonly localPorts: boolean;
    readonly sites: readonly string[];
    readonly writablePaths: readonly string[];
    readonly indentation: JsonIndentation;
  },
) {
  await addMissingSetting(
    workspace,
    ["sandbox", "enabled"],
    claudeSandbox.enabled,
    indentation,
  );

  await addListEntries(
    workspace,
    ["sandbox", "excludedCommands"],
    claudeSandbox.excludedCommands,
    indentation,
  );

  if (sites.length > 0) {
    await addListEntries(
      workspace,
      ["sandbox", "network", "allowedDomains"],
      sites,
      indentation,
    );
  }

  if (writablePaths.length > 0) {
    await addListEntries(
      workspace,
      ["sandbox", "filesystem", "allowWrite"],
      writablePaths,
      indentation,
    );
  }

  if (localPorts) {
    await addMissingSetting(
      workspace,
      ["sandbox", "network", "allowLocalBinding"],
      true,
      indentation,
    );
  }
}

/**
 * Writes metalbrain's hooks, the host's `permissions`, the subagent cache TTL,
 * the `sandbox` settings and Bash as the shell unless declined and, when set, the
 * attribution into `.claude/settings.json`, keeping the entries it does not own.
 */
export async function writeClaudeSettings(
  workspace: Workspace,
  {
    permissions,
    sandbox,
    localPorts,
    sites,
    writablePaths,
    bash,
    roots,
    conditions,
    indentation,
    subagentCacheTtl,
    attribution,
  }: {
    /**
     * Rules added to the settings' own, removing none.
     */
    permissions: ClaudePermissions;
    /**
     * Whether the Bash sandbox is turned on, unless the project's settings state
     * otherwise; `false` leaves its settings as found.
     */
    sandbox: boolean;
    /**
     * Whether that sandbox lets commands open local ports, unless the project's
     * settings state otherwise.
     */
    localPorts: boolean;
    /**
     * Sites that sandbox lets commands reach, each once, added to the settings'
     * own, removing none.
     */
    sites: readonly string[];
    /**
     * Paths outside the project that sandbox lets commands write, in the syntax
     * of Claude Code's settings, added to the settings' own, removing none.
     */
    writablePaths: readonly string[];
    /**
     * Whether Claude Code is set to run agents' commands in Bash, unless the
     * project's settings name a shell; `false` leaves them as found.
     */
    bash: boolean;
    /**
     * Markers each hook command finds the project root by.
     */
    roots: HookRoots;
    /**
     * What the hook commands hold for their checks to apply by.
     */
    conditions: HookConditions;
    /**
     * Indentation of the values written.
     */
    indentation: JsonIndentation;
    /**
     * Prompt cache lifetime of subagent requests.
     */
    subagentCacheTtl: SubagentCacheTtl;
    /**
     * Whether Claude Code credits itself; unset, its setting stays as found.
     */
    attribution?: boolean | undefined;
  },
): Promise<void> {
  await syncHooks(workspace, {
    file: claudeSettingsFile,
    hooks: listClaudeHooks(conditions),
    markers: claudeHookMarkers,
    roots,
    indentation,
  });

  await syncPermissions(workspace, permissions, indentation);

  if (sandbox) {
    await syncSandbox(workspace, {
      localPorts,
      sites,
      writablePaths,
      indentation,
    });
  }

  if (bash) {
    await addMissingSetting(
      workspace,
      ["env", claudeShell.variable],
      claudeShell.value,
      indentation,
    );
  }

  await updateSetting(
    workspace,
    ["subagentPromptCacheTtl"],
    indentation,
    (current) => {
      return current === subagentCacheTtl
        ? undefined
        : { value: subagentCacheTtl };
    },
  );

  if (attribution !== undefined) {
    await updateSetting(workspace, ["attribution"], indentation, (current) => {
      return isDeepStrictEqual(current, claudeHiddenAttribution) === attribution
        ? { value: attribution ? undefined : claudeHiddenAttribution }
        : undefined;
    });
  }
}
