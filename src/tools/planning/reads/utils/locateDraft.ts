import {
  draftExtension,
  issueDraftsDirectory,
} from "#tools/planning/reads/constants";
import type { File } from "#types";

export function locateDraft(stem: string): File {
  return `${issueDraftsDirectory}${stem}${draftExtension}`;
}
