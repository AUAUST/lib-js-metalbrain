import { homedir } from "node:os";
import { join } from "node:path";

import { array, boolean, looseObject, optional, string } from "valibot";

import { readTextFile } from "#foundation/filesystem";
import { parseJson } from "#foundation/json";
import { validate } from "#foundation/validation";
import {
  claudeLocalSettingsFile,
  claudeSettingsFile,
} from "#harnesses/claude/constants";
import type { SandboxSettings } from "#harnesses/claude/checks/types";
import type { Directory } from "#types";

const paths = optional(array(string()), []);

const settingsSchema = looseObject({
  sandbox: optional(
    looseObject({
      enabled: optional(boolean()),
      excludedCommands: paths,
      credentials: optional(looseObject({ preset: optional(string()) })),
      filesystem: optional(
        looseObject({ allowRead: paths, allowWrite: paths }),
      ),
    }),
  ),
});

// @debt managed settings and those of `--settings` are not read, so a sandbox only they turn on goes unseen, and a command only they exclude reads as held
/**
 * What the user's settings and those of the project at `root` state of Claude
 * Code's sandbox, `undefined` when they leave it off.
 *
 * @throws {Error} One of the files is no valid settings file.
 */
export async function readSandboxSettings(
  root: Directory,
  environment: Readonly<Record<string, string | undefined>>,
): Promise<SandboxSettings | undefined> {
  const { CLAUDE_CONFIG_DIR, CLAUDE_PROJECT_DIR } = environment;
  const project = CLAUDE_PROJECT_DIR ?? root;

  const files = [
    join(CLAUDE_CONFIG_DIR ?? join(homedir(), ".claude"), "settings.json"),
    join(project, claudeSettingsFile),
    join(project, claudeLocalSettingsFile),
  ];

  const settings = await Promise.all(
    files.map(async (file) => {
      const content = await readTextFile(file);

      return content === undefined
        ? undefined
        : validate(settingsSchema, parseJson(content, file), file).sandbox;
    }),
  );

  const stated = settings.filter((sandbox) => sandbox !== undefined);

  if (
    stated.findLast(({ enabled }) => {
      return enabled !== undefined;
    })?.enabled !== true
  ) {
    return;
  }

  return {
    excludedCommands: stated.flatMap((sandbox) => sandbox.excludedCommands),
    opensKeys: stated.some(({ credentials, filesystem }) => {
      return (
        credentials?.preset === "none" ||
        [
          ...(filesystem?.allowRead ?? []),
          ...(filesystem?.allowWrite ?? []),
        ].some((path) => /\.(?:gnupg|ssh)\b/.test(path))
      );
    }),
  };
}
