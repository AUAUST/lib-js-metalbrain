import { explainHookFailure } from "#harnesses/claude/hooks";
import {
  hasAnswer,
  measureHookAnswer,
  raiseHookEvent,
  refuseFor,
  type AnswerConditions,
  type AnswerFailure,
  type HookEvents,
  type HookVerdict,
} from "#hooks";
import type { ClaudeHost } from "#harnesses/claude/ports";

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
 * may apply by `conditions`, then `guard`, then runs `record`, each unless one
 * before refuses. What fails is told beside their verdict.
 *
 * @throws {Error} What failed, once nothing else answered.
 */
export async function raiseClaudeEvent<Event extends keyof HookEvents>(
  host: ClaudeHost,
  event: Event,
  moment: HookEvents[Event]["moment"],
  conditions?: AnswerConditions,
  {
    guard,
    record,
  }: {
    /**
     * A check only Claude Code needs, giving the reason it refuses for.
     */
    readonly guard?: {
      readonly name: string;
      check(): Promise<string | undefined>;
    };
    readonly record?: (() => Promise<void>) | undefined;
  } = {},
): Promise<HookVerdict | undefined> {
  const { verdict: answered, failures } = hasAnswer(event, moment, conditions)
    ? await raiseHookEvent(event, moment, await host.loadAnswers(), conditions)
    : { verdict: undefined, failures: [] };

  const failed = [...failures];

  async function askGuard() {
    if (guard === undefined || answered?.decision === "deny") {
      return;
    }

    const source = { name: guard.name, owner: "core" };

    return measureHookAnswer(source, async () => {
      return refuseFor(await guard.check());
    }).catch((error: unknown) => {
      failed.push({ ...source, error });
    });
  }

  const verdict = (await askGuard()) ?? answered;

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
