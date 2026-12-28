import { issueContracts } from "#tools/planning/contract/constants";

const planSections = new Set<string>([
  ...issueContracts.plan.sections,
  ...issueContracts.plan.logs,
]);

export function isModelSection(name: string) {
  return !planSections.has(name);
}
