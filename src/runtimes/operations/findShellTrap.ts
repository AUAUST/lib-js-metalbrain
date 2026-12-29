import {
  explainUnreadableShell,
  parseShell,
  readShellLiteral,
  readShellProgram,
  readShellText,
  type ShellAssignment,
  type ShellCommand,
  type ShellWord,
} from "#foundation/shell";
import {
  commandPathPrefix,
  metalbrainProgram,
  type trappedPrograms,
} from "#runtimes/constants";
import type { BinaryTrapFinder } from "#runtimes/ports";

type TrappedProgram = (typeof trappedPrograms)[number];

const pnpmRunners = new Set(["exec", "run"]);

// @debt pnpm's options taking a separate value are listed by hand, so one missing here reads its value as the binary
const pnpmValueOptions = new Set([
  "-C",
  "--dir",
  "-F",
  "--filter",
  "--filter-prod",
  "--loglevel",
  "--reporter",
  "--workspace-concurrency",
  "--test-pattern",
  "--changed-files-ignore-pattern",
]);

function findZshTrap({ words }: ShellCommand) {
  const word = words.find((candidate) => {
    return (
      candidate.kind === "expansion" &&
      candidate.source.startsWith(commandPathPrefix)
    );
  });

  if (word !== undefined) {
    return `zsh expands the word \`${readShellText(word)}\`, starting with \`=\`, as a command path: quote it or reword it`;
  }
}

function findSedTrap(args: readonly ShellWord[]) {
  for (const [index, arg] of args.entries()) {
    const text = readShellLiteral(arg);

    if (text === "--") {
      return;
    }

    if (text === undefined || !/^-[A-Za-z]*i$/.test(text)) {
      continue;
    }

    const next = args[index + 1];

    if (next === undefined || readShellLiteral(next) !== "") {
      return "BSD `sed` reads the word after `-i` as the backup suffix: write `sed -i '' …`";
    }

    return;
  }
}

const killValueOptions = new Set(["-n", "-s"]);

const killListOptions = new Set(["-L", "-l"]);

function findKillOperandsStart(args: readonly ShellWord[]) {
  const option = args[0] === undefined ? undefined : readShellText(args[0]);

  if (option !== undefined && killListOptions.has(option)) {
    return;
  }

  const start = (
    option === undefined || !option.startsWith("-") || option === "--"
  )
    ? 0
    : killValueOptions.has(option)
      ? 2
      : 1;

  return readShellLiteral(args[start]) === "--" ? start + 1 : start;
}

const doubleQuoted = /"(?:\\.|[^"\\])*"/gs;

function isSplit(word: ShellWord) {
  return (
    word.kind !== "literal" &&
    /[$`{]/.test(word.source.replaceAll(doubleQuoted, ""))
  );
}

const startedProcess = "!";

function readVariable(word: ShellWord) {
  if (word.kind !== "expansion") {
    return;
  }

  const match = /^\$(?:(?<bare>\w+|!)|\{(?<braced>\w+|!)\})$/.exec(
    word.source.replace(/^"(.*)"$/s, "$1"),
  );

  return match?.groups?.bare ?? match?.groups?.braced;
}

function holdsStartedProcess(
  name: string,
  assignments: readonly ShellAssignment[],
) {
  const values = assignments
    .filter((assignment) => assignment.name === name)
    .map(({ value }) => value)
    .filter((value) => readShellLiteral(value) !== "");

  return (
    values.length > 0 &&
    values.every((value) => readVariable(value) === startedProcess)
  );
}

function isSingleProcess(
  word: ShellWord,
  assignments: readonly ShellAssignment[],
) {
  const variable = readVariable(word);

  if (variable !== undefined) {
    return (
      variable === startedProcess || holdsStartedProcess(variable, assignments)
    );
  }

  return /^(?:[1-9]\d*|%.+)$/.test(readShellLiteral(word) ?? "");
}

function findKillTrap(
  args: readonly ShellWord[],
  _program: string,
  assignments: readonly ShellAssignment[],
) {
  const start = findKillOperandsStart(args);

  if (start === undefined) {
    return;
  }

  const split = args.slice(0, start).find(isSplit);

  if (split !== undefined) {
    const source = readShellText(split);

    return `the shell may split \`${source}\` into processes for \`kill\` to signal: quote what it expands, as in \`-"$signal"\``;
  }

  const target = args.slice(start).find((word) => {
    return !isSingleProcess(word, assignments);
  });

  if (target === undefined) {
    return;
  }

  const source = readShellText(target);

  return `\`kill ${source}\` may signal processes you did not start, apps included: name each process you started by its PID, \`$!\` or a variable this same command only assigns from it, as in \`pid=$!; kill "$pid"\`, or let the tool's timeout end a hung command`;
}

const signalPrograms = new Set(["kill", "killall", "pkill"]);

// @debt the BSD options of `xargs` taking a value are listed by hand, so a GNU long option's separate value reads as the program
const xargsValueOption = /^-[^EIJLPRSadns]*[EIJLPRSadns]$/;

function findXargsTrap(args: readonly ShellWord[]) {
  let index = 0;
  let text = readShellLiteral(args[index]);

  while (text?.startsWith("-") === true) {
    index += xargsValueOption.test(text) ? 2 : 1;
    text = readShellLiteral(args[index]);
  }

  const program = readShellProgram(args[index]);

  if (program !== undefined && signalPrograms.has(program)) {
    return `\`xargs ${program}\` signals whatever it reads, processes you did not start and apps included: signal only a process you started, with \`kill <pid>\`, or \`pid=$!; kill "$pid"\` in the command starting it`;
  }
}

function skipPnpmOptions(args: readonly ShellWord[], start: number) {
  let index = start;
  let text = readShellLiteral(args[index]);

  while (text?.startsWith("-") === true) {
    index += pnpmValueOptions.has(text) ? 2 : 1;
    text = readShellLiteral(args[index]);
  }

  return index;
}

function readPnpmBinary(args: readonly ShellWord[]) {
  const first = skipPnpmOptions(args, 0);

  const start = pnpmRunners.has(readShellLiteral(args[first]) ?? "")
    ? skipPnpmOptions(args, first + 1)
    : first;

  return { name: readShellLiteral(args[start]), args: args.slice(start + 1) };
}

function findMetalbrainTrap(args: readonly ShellWord[]) {
  for (const arg of args) {
    if (arg.kind !== "literal") {
      return `the shell expands \`${arg.source}\` before metalbrain reads it, running any command it holds: pass metalbrain text arguments in single quotes, writing \`'\\''\` for a single quote inside`;
    }
  }
}

function refuseNpm(program: string) {
  return `the project runs its tools through pnpm, never \`${program}\`: run a binary as \`pnpm exec <bin>\` and a script as \`pnpm <script>\``;
}

function refusePatternSignal(program: string) {
  return `\`${program}\` signals every process of yours its pattern matches, apps included, and BSD \`pkill\` reads options after the pattern as more patterns: signal only a process you started, with \`kill <pid>\`, or let the tool's timeout end a hung command`;
}

type ProgramTrapFinder = (
  args: readonly ShellWord[],
  program: string,
  assignments: readonly ShellAssignment[],
) => string | undefined;

const programTraps: Record<TrappedProgram, ProgramTrapFinder> = {
  kill: findKillTrap,
  killall: (_args, program) => refusePatternSignal(program),
  metalbrain: findMetalbrainTrap,
  npm: (_args, program) => refuseNpm(program),
  npx: (_args, program) => refuseNpm(program),
  pkill: (_args, program) => refusePatternSignal(program),
  sed: findSedTrap,
  timeout() {
    return "macOS has no `timeout`: use the tool's own timeout, such as the Bash tool's `timeout` parameter";
  },
};

const programTrapFinders = new Map<string, ProgramTrapFinder>([
  ...Object.entries(programTraps),
  ["xargs", findXargsTrap],
]);

function findCommandTrap(
  { words }: ShellCommand,
  assignments: readonly ShellAssignment[],
  binaryTraps: readonly BinaryTrapFinder[],
) {
  const [name, ...args] = words;
  const program = readShellProgram(name);

  if (program === undefined) {
    return;
  }

  if (program !== "pnpm") {
    return programTrapFinders.get(program)?.(args, program, assignments);
  }

  const binary = readPnpmBinary(args);

  if (binary.name === undefined) {
    return;
  }

  if (binary.name === metalbrainProgram) {
    return findMetalbrainTrap(binary.args);
  }

  for (const findBinaryTrap of binaryTraps) {
    const trap = findBinaryTrap(binary.name, binary.args);

    if (trap !== undefined) {
      return trap;
    }
  }
}

/**
 * Finds the first shell trap the Bash `command` falls into on macOS, under zsh
 * unless `shell` is `bash`: `npx`, `npm`, a `metalbrain` argument the shell
 * expands, a signal to unproven processes and those `binaryTraps` find included,
 * returning its fix or `undefined`. A command that is no valid Bash is a trap.
 */
export function findShellTrap(
  command: string,
  {
    shell,
    binaryTraps = [],
  }: {
    /**
     * The name of the shell running `command`, taken for zsh when unknown.
     */
    readonly shell?: string | undefined;
    readonly binaryTraps?: readonly BinaryTrapFinder[];
  } = {},
) {
  let commands;

  try {
    commands = parseShell(command);
  } catch (error) {
    const unreadable = explainUnreadableShell(error);

    if (unreadable === undefined) {
      throw error;
    }

    return unreadable;
  }

  const assignments = commands.flatMap((shellCommand) => {
    return shellCommand.assignments;
  });

  for (const shellCommand of commands) {
    const trap = (
      (shell === "bash" ? undefined : findZshTrap(shellCommand)) ??
      findCommandTrap(shellCommand, assignments, binaryTraps)
    );

    if (trap !== undefined) {
      return trap;
    }
  }
}
