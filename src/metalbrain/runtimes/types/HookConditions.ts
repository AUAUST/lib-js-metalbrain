import type { AnswerConditions } from "#metalbrain/hooks";

/**
 * What decides whether a hook's check applies, as plain data sync writes into
 * the hook's command, so a call it does not apply to loads no project.
 */
export interface HookConditions {
  /**
   * Characters a shell output may hold before its notice.
   */
  readonly outputLimit: number;
  /**
   * When each answer to an event applies.
   */
  readonly answers: AnswerConditions;
}
