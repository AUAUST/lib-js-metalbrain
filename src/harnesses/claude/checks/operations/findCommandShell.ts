import { existsSync } from "node:fs";
import { basename, delimiter, join } from "node:path";

import { claudeShell } from "#harnesses/claude/constants";

const supportedShells = new Set(["bash", "zsh"]);

// @debt a session open when sync writes the variable shares it with its hooks at once but keeps its shell until restarted, so a word only zsh expands passes there and fails
/**
 * The name of the shell Claude Code runs commands in, by the `environment` its
 * hooks share: the one its variable names when installed, otherwise the user's.
 */
export function findCommandShell(
  environment: Readonly<Record<string, string | undefined>>,
): string | undefined {
  const { [claudeShell.variable]: chosen, SHELL, PATH = "" } = environment;

  return [chosen, SHELL]
    .filter((shell) => shell !== undefined)
    .filter((shell) => {
      const paths = shell.includes("/")
        ? [shell]
        : PATH.split(delimiter).map((directory) => join(directory, shell));

      return supportedShells.has(basename(shell)) && paths.some(existsSync);
    })
    .map((shell) => basename(shell))
    .at(0);
}
