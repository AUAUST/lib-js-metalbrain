import type { IssueCopy } from "#tools/planning/reads/types/IssueCopy.ts";

export interface StoredCopy extends IssueCopy {
  readonly refreshed: number;
}
