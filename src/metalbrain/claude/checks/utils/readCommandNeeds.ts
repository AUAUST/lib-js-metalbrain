import { holdsTrapWord } from "#metalbrain/claude/checks/utils/holdsTrapWord.ts";
import {
  commandPathPrefix,
  trappedPrograms,
} from "#metalbrain/runtimes/constants";

const commandPath = new RegExp(
  `(?<![^\\s;&|()\`])${RegExp.escape(commandPathPrefix)}`,
);

/**
 * Which of metalbrain's own guards a shell command calls for, by its words.
 */
export function readCommandNeeds(command: string): {
  /**
   * The commit gate's guard.
   */
  readonly git: boolean;
  /**
   * The issue gate's guard.
   */
  readonly issues: boolean;
  /**
   * The guard of metalbrain's own shell traps.
   */
  readonly traps: boolean;
} {
  return {
    git: /\bgit\b/.test(command),
    issues: /\bgh\b/.test(command) && /issue/i.test(command),
    traps: holdsTrapWord(command, trappedPrograms) || commandPath.test(command),
  };
}
