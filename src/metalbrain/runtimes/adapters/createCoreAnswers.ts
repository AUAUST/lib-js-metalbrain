import {
  commandPathPrefix,
  trappedPrograms,
} from "#metalbrain/runtimes/constants";
import type { HookAnswer } from "#metalbrain/hooks";
import type { BinaryTrap } from "#metalbrain/runtimes/ports";
import type { Directory } from "#types";

const trapPatterns = [
  String.raw`(?<![\w.-])(?:${trappedPrograms.join("|")})(?![\w./-])`,
  `(?<![^\\s;&|()\`])${commandPathPrefix}`,
];

/**
 * Metalbrain's own answers to the events of a run, its shell traps also tried on
 * commands matching `patterns`. Without `words`, any command asks for `listTraps`.
 */
export function createCoreAnswers({
  patterns,
  words,
  listTraps,
}: {
  readonly patterns: readonly string[];
  readonly words?: readonly string[] | undefined;
  listTraps(directory: Directory): Promise<readonly BinaryTrap[]>;
}): readonly [HookAnswer<"command">, HookAnswer<"dispatch">] {
  const pattern = [...trapPatterns, ...patterns].join("|");

  return [
    {
      event: "command",
      name: "shellTraps",
      owner: "core",
      ...(words === undefined
        ? {}
        : {
            when: { words, pattern },
          }),
      async load() {
        const {
          checkShellTraps,
        } = await import("#metalbrain/runtimes/operations/checkShellTraps.ts");

        return async (moment, { when, fail }) => {
          const reason = await checkShellTraps(moment, {
            pattern: when?.pattern ?? pattern,
            words: when?.words,
            listTraps: () => listTraps(moment.directory),
            fail,
          });

          return reason === undefined
            ? undefined
            : { decision: "deny", reason };
        };
      },
    },
    {
      event: "dispatch",
      name: "isolatedReport",
      owner: "core",
      when: { isolated: true },
      async load() {
        const {
          checkIsolatedReport,
        } = await import("#metalbrain/runtimes/utils/checkIsolatedReport.ts");

        return ({ brief }) => {
          const reason = checkIsolatedReport(brief);

          return reason === undefined
            ? undefined
            : { decision: "deny", reason };
        };
      },
    },
  ];
}
