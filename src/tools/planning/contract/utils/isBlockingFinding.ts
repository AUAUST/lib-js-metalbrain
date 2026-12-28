import type { IssueFinding } from "#tools/planning/contract/types";

export function isBlockingFinding({ severity }: IssueFinding) {
  return severity === undefined;
}
