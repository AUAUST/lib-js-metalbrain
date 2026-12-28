import type { CachedRelation } from "#tools/planning/reads/types/CachedRelation.ts";

export interface ClosedSubIssue {
  readonly kind: "closed";
  readonly reference: string;
  readonly relation: CachedRelation;
}
