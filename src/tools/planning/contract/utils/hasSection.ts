import type { ParsedIssueBody } from "#tools/planning/contract/types";

export function hasSection(parsed: ParsedIssueBody, name: string) {
  return parsed.sections.some((section) => section.name === name);
}
