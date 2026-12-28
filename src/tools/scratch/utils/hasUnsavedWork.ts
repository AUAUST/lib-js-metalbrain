import { keys } from "@auaust/toolkit/object";

import type { UnsavedWork } from "#tools/scratch/types";

export function hasUnsavedWork({ files, commits }: UnsavedWork): boolean {
  return keys(files).length > 0 || commits.length > 0;
}
