import { explainHookFailure } from "#metalbrain/claude/hooks";
import {
  hasAnswer,
  raiseHookEvent,
  type AnswerConditions,
  type AnswerFailure,
  type HookEvents,
  type HookVerdict,
} from "#metalbrain/hooks";
import type { ClaudeHost } from "#metalbrain/claude/ports";

function describeFailures(failures: readonly AnswerFailure[]): Error {
  const messages = Map.groupBy(failures, ({ error }) => {
    return error instanceof Error ? error.message : error;
  });

  const described = [...messages].map(([message, failed]) => {
    const names = failed.map(({ name, owner }) => `\`${name}\` (${owner})`);

    return `${names.join(", ")}: ${String(message)}`;
  });

  return new Error(described.join("\n"));
}

function addFailure(verdict: HookVerdict, failure: string): HookVerdict {
  return verdict.decision === "deny"
    ? { ...verdict, reason: `${verdict.reason}\n${failure}` }
    : {
        ...verdict,
        context: `${verdict.context}\n${failure}`,
        notify: true,
      };
}

/**
 * Asks the answers of `host` to this `moment` of `event`, loaded only when one
 * may apply by `conditions`, then runs `record` unless one refuses. What fails
 * is told beside their verdict.
 *
 * @throws {Error} What failed, once nothing else answered.
 */
export async function raiseClaudeEvent<Event extends keyof HookEvents>(
  host: ClaudeHost,
  event: Event,
  moment: HookEvents[Event]["moment"],
  conditions?: AnswerConditions,
  record?: () => Promise<void>,
): Promise<HookVerdict | undefined> {
  const { verdict, failures } = hasAnswer(event, moment, conditions)
    ? await raiseHookEvent(event, moment, await host.loadAnswers(), conditions)
    : { verdict: undefined, failures: [] };

  const failed = [...failures];

  if (verdict?.decision !== "deny") {
    await record?.().catch((error: unknown) => {
      failed.push({
        name: "shellChanges",
        owner: "core",
        error,
      });
    });
  }

  if (failed.length === 0) {
    return verdict;
  }

  const failure = describeFailures(failed);

  if (verdict === undefined) {
    throw failure;
  }

  return addFailure(verdict, explainHookFailure(failure));
}
