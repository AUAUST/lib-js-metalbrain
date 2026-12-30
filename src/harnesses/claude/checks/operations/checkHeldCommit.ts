import { explainUnreadableShell, parseShell } from "#foundation/shell";
import { readSandboxSettings } from "#harnesses/claude/checks/operations/readSandboxSettings.ts";
import { findSandboxHold } from "#harnesses/claude/checks/utils/findSandboxHold.ts";
import { isExcludedCommand } from "#harnesses/claude/checks/utils/isExcludedCommand.ts";
import { listSigningCommits } from "#harnesses/claude/checks/utils/listSigningCommits.ts";
import { refuseFor, type HookMoment, type HookVerdict } from "#hooks";
import type { ClaudeHost } from "#harnesses/claude/ports";

const signingForm = "git commit -m <message>";

function parseReadable(command: string) {
  try {
    return parseShell(command);
  } catch (error) {
    if (explainUnreadableShell(error) === undefined) {
      throw error;
    }

    return [];
  }
}

/**
 * Refuses the commit `command` holds when it cannot sign: Claude Code's sandbox,
 * on and excluding a plain `git commit`, keeps this form of it from the signing
 * key. `undefined` when it may sign, or its checkout signs nothing.
 *
 * @throws {Error} A settings file is not valid.
 */
export async function checkHeldCommit(
  host: ClaudeHost,
  command: string,
  { directory, root }: Pick<HookMoment, "directory" | "root">,
): Promise<HookVerdict | undefined> {
  if (/gpgsign/i.test(command)) {
    return;
  }

  const commands = parseReadable(command);
  const commits = listSigningCommits(commands, directory);

  if (commits.length === 0) {
    return;
  }

  const sandbox = await readSandboxSettings(root, process.env);

  if (
    sandbox === undefined ||
    sandbox.opensKeys ||
    !isExcludedCommand(signingForm, sandbox.excludedCommands)
  ) {
    return;
  }

  const hold = findSandboxHold(command, commands, sandbox.excludedCommands);

  if (hold === undefined) {
    return;
  }

  for (const commit of commits) {
    if (
      commit.asksToSign ||
      (commit.directory !== undefined &&
        (await host.signsCommits(commit.directory)))
    ) {
      return refuseFor(
        `Claude Code's sandbox would keep this commit from its signing key, after its whole gate ran, because of ${hold}. In the checkout the call runs in, a plain \`git commit\`, alone in its call, signs`,
      );
    }
  }
}
