import { formatMarkdownTable } from "#foundation/markdown";
import type { HookCall } from "#metalbrain/hooks";

/**
 * A table of where the milliseconds of each check went, with the hook
 * call that ran it.
 */
export function formatHookAnswers(
  checks: readonly {
    readonly call: HookCall & { readonly agent: string };
    readonly answer: NonNullable<HookCall["answers"]>[number];
  }[],
): string {
  return formatMarkdownTable(
    [
      "Start",
      "Agent",
      "Hook",
      "Check",
      "Owner",
      "Outcome",
      "Total",
      "Metalbrain",
      "Config",
      "Host",
      "Commands and requests",
    ],
    checks.map(({ call, answer }) => {
      const { parts } = answer;

      return [
        call.start,
        call.agent,
        [call.event, call.check].filter(Boolean).join(" "),
        answer.name,
        answer.owner,
        answer.outcome,
        String(answer.total),
        String(parts.metalbrain),
        String(parts.config),
        String(parts.host),
        String(parts.external),
      ];
    }),
  );
}
