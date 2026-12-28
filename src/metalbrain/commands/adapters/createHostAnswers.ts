import {
  measureHookPart,
  resolveHookDirectory,
  type HookAnswer,
} from "#metalbrain/hooks";
import type { ProjectSource } from "#metalbrain/commands/ports";
import type { HookGuards } from "#metalbrain/config";
import type { Directory } from "#types";

/**
 * The answers of the program hosting metalbrain to the events of a run, by the
 * functions it gives. Without `lintedEndings`, any edited file asks for its lint.
 */
export function createHostAnswers({
  loadGuards,
  loadSource,
  lintedEndings,
}: {
  loadGuards(directory: Directory): Promise<HookGuards>;
  loadSource(directory: Directory): Promise<ProjectSource>;
  readonly lintedEndings?: readonly string[] | undefined;
}): readonly [
  HookAnswer<"command"> & { readonly when: { readonly pattern: string } },
  HookAnswer<"edit">,
  HookAnswer<"stop">,
] {
  return [
    {
      event: "command",
      name: "commitGate",
      owner: "host",
      when: { pattern: String.raw`\bgit\b` },
      async load() {
        const {
          checkGateBypass,
        } = await import("#metalbrain/commands/operations/checkGateBypass.ts");

        return async ({ command, directory }) => {
          const reason = await checkGateBypass(
            await loadGuards(directory),
            command,
          );

          return reason === undefined
            ? undefined
            : { decision: "deny", reason };
        };
      },
    },
    {
      event: "edit",
      name: "lint",
      owner: "host",
      ...(lintedEndings === undefined
        ? {}
        : {
            when: { endings: lintedEndings },
          }),
      load() {
        return Promise.resolve(async ({ directory, files }) => {
          const { host } = await loadSource(directory);

          const reports = await Promise.all(
            files.map((file) => {
              return measureHookPart("host", () => {
                return host.lintEdit?.(file);
              });
            }),
          );

          const found = reports.filter((report) => report !== undefined);

          return found.length === 0
            ? undefined
            : { decision: "context", context: found.join("\n") };
        });
      },
    },
    {
      event: "stop",
      name: "stopCheck",
      owner: "host",
      async load() {
        const {
          checkGatedStop,
        } = await import("#metalbrain/commands/operations/checkGatedStop.ts");

        return async (moment) => {
          const directory = resolveHookDirectory(moment.directory);

          const { root } = await loadSource(directory);

          const reason = await checkGatedStop(
            await loadGuards(directory),
            root,
            { ...moment, directory },
          );

          return reason === undefined
            ? undefined
            : { decision: "deny", reason };
        };
      },
    },
  ];
}
