import type { CachedComment } from "#tools/planning/reads/types/CachedComment.ts";
import type { File } from "#types";

export interface CommentRead extends CachedComment {
  readonly file: File;
}
