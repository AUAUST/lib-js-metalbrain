import { fetchedExtension } from "#tools/planning/drafts/constants";
import { issueDraftsDirectory } from "#tools/planning/reads/constants";
import type { File } from "#types";

export function locateFetchedIssue(stem: string): File {
  return `${issueDraftsDirectory}${stem}${fetchedExtension}`;
}
