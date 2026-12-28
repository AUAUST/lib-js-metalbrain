import { createHookAnswers } from "#workflows/commands/adapters/createHookAnswers.ts";
import type { AnswerConditions } from "#hooks";
import type { HookConditions } from "#runtimes";
import type { ProjectSource } from "#workflows/commands/ports";

/**
 * What decides which calls the hooks of `source`'s project check.
 */
export async function loadHookConditions(
  source: ProjectSource,
): Promise<HookConditions> {
  const [{ outputLimit }, trapWords, lintedEndings] = await Promise.all([
    source.loadAgents(),
    source.loadTrapWords(),
    source.host.listLintedEndings?.(),
  ]);

  const answers = createHookAnswers(
    () => {
      throw new Error("Listing the conditions of answers loads no project");
    },
    { trapWords, lintedEndings },
  );

  const events = Map.groupBy(answers, ({ event }) => event);

  const conditions: AnswerConditions = Object.fromEntries(
    [...events].map(([event, answering]) => {
      return [
        event,
        Object.fromEntries(
          answering.map(({ name, when = {} }) => [name, when]),
        ),
      ];
    }),
  );

  return { outputLimit, answers: conditions };
}
