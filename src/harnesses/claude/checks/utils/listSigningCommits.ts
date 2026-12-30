import { resolve } from "node:path";

import {
  readShellLiteral,
  readShellProgram,
  type ShellCommand,
} from "#foundation/shell";
import type { Directory } from "#types";

const directoryChanges = new Set(["cd", "pushd", "popd"]);

function readGitCall({ words }: ShellCommand) {
  const [program, ...args] = words;

  if (readShellProgram(program) !== "git") {
    return;
  }

  let index = 0;

  const directories: (string | undefined)[] = [];

  for (;;) {
    const option = readShellLiteral(args[index]);

    if (option?.startsWith("-") !== true) {
      break;
    }

    if (option === "-C") {
      directories.push(readShellLiteral(args[index + 1]));
    }

    index += ["-C", "-c", "--git-dir", "--work-tree"].includes(option) ? 2 : 1;
  }

  return {
    directories,
    subcommand: readShellLiteral(args[index]),
    options: args.slice(index + 1).map((word) => readShellLiteral(word)),
  };
}

function resolveKnown(
  from: Directory | undefined,
  to: string | undefined,
): Directory | undefined {
  return from === undefined || to === undefined ? undefined : resolve(from, to);
}

/**
 * The `git commit` calls among `commands`, run from `directory`, that may
 * sign: whether each asks to, and where it runs, `undefined` when only
 * the shell can tell.
 */
export function listSigningCommits(
  commands: readonly ShellCommand[],
  directory: Directory,
): readonly {
  readonly directory: Directory | undefined;
  readonly asksToSign: boolean;
}[] {
  let current: Directory | undefined = directory;

  const commits = [];

  for (const command of commands) {
    const program = readShellProgram(command.words[0]);

    if (program !== undefined && directoryChanges.has(program)) {
      current = program === "cd" && command.words.length === 2
        ? resolveKnown(current, readShellLiteral(command.words[1]))
        : undefined;

      continue;
    }

    const call = readGitCall(command);

    if (
      call?.subcommand !== "commit" ||
      call.options.some((option) => {
        return option === "--dry-run" || option === "--no-gpg-sign";
      })
    ) {
      continue;
    }

    commits.push({
      directory: call.directories.reduce(resolveKnown, current),
      asksToSign: call.options.some((option) => {
        return option !== undefined && /^(?:-S|--gpg-sign)/.test(option);
      }),
    });
  }

  return commits;
}
