import {
  planningSection,
  questionsSection,
} from "#tools/planning/contract/constants";
import { hasSection } from "#tools/planning/contract/utils/hasSection.ts";
import type { ParsedIssueBody } from "#tools/planning/contract/types";

export function listOpenSections(parsed: ParsedIssueBody): string[] {
  return [planningSection, questionsSection].filter((name) => {
    return hasSection(parsed, name);
  });
}
