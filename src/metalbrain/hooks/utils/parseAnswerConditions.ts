import { isRecord } from "#metalbrain/hooks/utils/isRecord.ts";
import type { AnswerConditions } from "#metalbrain/hooks/types";

function isAnswerConditions(value: unknown): value is AnswerConditions {
  return (
    isRecord(value) &&
    Object.values(value).every((answers) => {
      return isRecord(answers) && Object.values(answers).every(isRecord);
    })
  );
}

/**
 * The conditions a hook's command holds as JSON.
 *
 * @throws {Error} When `text` holds none.
 */
export function parseAnswerConditions(text: string): AnswerConditions {
  const value: unknown = JSON.parse(text);

  if (!isAnswerConditions(value)) {
    throw new Error(`Invalid conditions: ${text}`);
  }

  return value;
}
