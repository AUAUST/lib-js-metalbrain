import { measureHookAnswer } from "#metalbrain/hooks/operations/measureHookAnswer.ts";
import { meetsCondition } from "#metalbrain/hooks/utils/meetsCondition.ts";
import type { AnyHookAnswer, HookAnswer } from "#metalbrain/hooks/ports";
import type {
  AnswerConditions,
  AnswerFailure,
  HookEvents,
  HookVerdict,
} from "#metalbrain/hooks/types";

type ContextVerdict = Extract<HookVerdict, { readonly decision: "context" }>;

function joinContexts(
  contexts: readonly ContextVerdict[],
): HookVerdict | undefined {
  return contexts.length === 0
    ? undefined
    : {
        decision: "context",
        context: contexts.map(({ context }) => context).join("\n"),
        ...(contexts.some(({ notify }) => notify) ? { notify: true } : {}),
      };
}

/**
 * Asks the `answers` applying to this `moment` of `event`, one after the other, by
 * `conditions` or, without them, by what each states. The first refusal ends it;
 * contexts are joined. One failing leaves the others answering, and is told apart.
 */
export async function raiseHookEvent<Event extends keyof HookEvents>(
  event: Event,
  moment: HookEvents[Event]["moment"],
  answers: readonly AnyHookAnswer[],
  conditions?: AnswerConditions,
): Promise<{
  readonly verdict: HookVerdict | undefined;
  readonly failures: readonly AnswerFailure[];
}> {
  const failures: AnswerFailure[] = [];

  const contexts: ContextVerdict[] = [];

  const stated:
    | Readonly<Record<string, HookEvents[Event]["when"]>>
    | undefined = conditions && (conditions[event] ?? {});

  const waiting = answers.filter((answer) => {
    return answer.event === event;
  }) as readonly unknown[] as readonly HookAnswer<Event>[];

  for (const answer of waiting) {
    const { name, owner } = answer;

    const when = stated === undefined ? answer.when : stated[name];

    if (
      (stated !== undefined && when === undefined) ||
      !meetsCondition(event, moment, when)
    ) {
      continue;
    }

    const fail = (error: unknown) => {
      failures.push({
        name,
        owner,
        error,
      });
    };

    const verdict = await measureHookAnswer(answer, async () => {
      const respond = await answer.load();

      return respond(moment, { when, fail });
    }).catch((error: unknown) => {
      fail(error);
    });

    if (verdict?.decision === "deny") {
      return { verdict, failures };
    }

    if (verdict !== undefined) {
      contexts.push(verdict);
    }
  }

  return { verdict: joinContexts(contexts), failures };
}
