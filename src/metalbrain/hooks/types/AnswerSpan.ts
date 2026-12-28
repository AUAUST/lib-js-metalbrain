/**
 * The stretch of a hook call one answer took, its loading included, in
 * milliseconds since its process started.
 */
export interface AnswerSpan {
  readonly start: number;
  readonly end: number;
  readonly name: string;
  readonly owner: string;
  readonly outcome: "silent" | "answered" | "failed";
}
