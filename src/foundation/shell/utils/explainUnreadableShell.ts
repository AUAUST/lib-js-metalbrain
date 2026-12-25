import { isError } from "@auaust/toolkit/error";

/**
 * Why a guard refuses a command whose parsing threw `error`, or `undefined` for
 * another failure. Reads its name, as a host may hold its own copy of the class.
 */
export function explainUnreadableShell(error: unknown): string | undefined {
  if (isError(error) && error.name === "ShellSyntaxError") {
    return `the command is not valid shell: ${error.message}; no guard can check it, so rewrite it in POSIX sh, without zsh-only syntax`;
  }
}
