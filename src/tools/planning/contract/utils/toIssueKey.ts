import type { IssueLocation } from "#tools/planning/contract/types";

export function toIssueKey({ repository, number }: IssueLocation): string {
  return `${repository.toLowerCase()}#${number}`;
}
