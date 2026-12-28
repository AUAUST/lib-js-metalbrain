import { answerMeasure } from "#metalbrain/hooks/constants";
import type { AnswerSpan, HookVerdict } from "#metalbrain/hooks/types";

/**
 * Runs `run`, its time and outcome recorded in the hook call it belongs to as
 * the answer `name` of `owner`.
 */
export async function measureHookAnswer(
  { name, owner }: Pick<AnswerSpan, "name" | "owner">,
  run: () => Promise<HookVerdict | undefined>,
): Promise<HookVerdict | undefined> {
  const start = performance.now();

  let outcome: AnswerSpan["outcome"] = "failed";

  try {
    const verdict = await run();

    outcome = verdict === undefined ? "silent" : "answered";

    return verdict;
  } finally {
    performance.measure(answerMeasure, {
      start,
      detail: {
        name,
        owner,
        outcome,
      },
    });
  }
}
