import { findIssueStem, type StemContext } from "#tools/planning/reads";
import type { IssueLocation } from "#tools/planning/contract";

export function toLocalStem(
  location: IssueLocation,
  context: StemContext,
): string {
  const stem = findIssueStem(location, context);

  if (stem === undefined) {
    throw new Error(
      `${location.repository}#${location.number} is in a repository that is not registered: add it to \`github.repositories\``,
    );
  }

  return stem;
}
