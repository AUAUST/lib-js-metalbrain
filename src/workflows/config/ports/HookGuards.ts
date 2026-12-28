import type { AgentRun, BinaryTrap } from "#runtimes";
import type { Directory, Files } from "#types";

/**
 * The guards only the program hosting metalbrain can give its hooks, each optional
 * and loading its code only when asked, as hooks run on every tool call.
 */
export interface HookGuards {
  /**
   * The part of a shell command skipping the commit gate, or `undefined`.
   * Without it, none is found.
   *
   * @throws {SyntaxError} The command is not valid shell, the error named
   * `ShellSyntaxError`.
   */
  findGateBypass?(
    command: string,
  ): string | undefined | Promise<string | undefined>;
  /**
   * The shell traps of the host's own binaries, their words read on every shell
   * command. Without it, there is none beside metalbrain's own.
   */
  listBinaryTraps?(): readonly BinaryTrap[] | Promise<readonly BinaryTrap[]>;
  /**
   * Why `run`, working in `directory`, may not stop yet, or `undefined` when it
   * may. `files` are the absolute paths of the uncommitted files the run changed
   * itself, never empty: another run's are no reason to refuse it. Outside a Git
   * checkout, they are the project's files its edit tools wrote, ignored ones
   * included. Without it, every run stops.
   */
  checkStop?(
    directory: Directory,
    run: Pick<AgentRun, "runtime" | "session" | "agent"> & {
      readonly files: Files;
    },
  ): string | undefined | Promise<string | undefined>;
}
