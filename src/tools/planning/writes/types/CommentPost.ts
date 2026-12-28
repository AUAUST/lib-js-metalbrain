import type { CommentWrite } from "#tools/planning/writes/types/CommentWrite.ts";

export interface CommentPost extends CommentWrite {
  readonly warnings: readonly string[];
}
