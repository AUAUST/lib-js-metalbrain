import { freeze } from "@auaust/toolkit/object";

import {
  recordFileExtension,
  recordIndexName,
  workKind,
} from "#tools/records/store/constants";
import type { GroupedRecordKind } from "#tools/records/store";
import type { Directory, File, Globs } from "#types";

/**
 * Directory holding a group file per backlog category and their index.
 */
export const backlogDirectory = ".ai/backlog" satisfies Directory;

/**
 * Record kind of backlog entries, grouped by category.
 */
export const backlog = freeze({
  ...workKind,
  name: "backlog",
  namespace: "BL",
  purpose: "Work deferred and findings no issue tracks.",
  location: freeze({ directory: backlogDirectory }),
} as const) satisfies GroupedRecordKind;

/**
 * Generated index of the backlog's categories and entries.
 */
export const backlogRecordIndex = `${backlogDirectory}/${recordIndexName}${recordFileExtension}` satisfies File;

/**
 * Files outside the records whose entry IDs the record migrations rewrite.
 */
export const backlogReferenceFiles = freeze([
  ".ai/**/*.md",
] as const) satisfies Globs;

/**
 * Notes file of ideas, bugs and follow-ups that curation turns into
 * backlog entries.
 */
export const scratchpadFile = ".ai/scratchpad.md" satisfies File;

/**
 * Line written into a new scratchpad, telling what it is for.
 */
export const scratchpadPlaceholder = "Write ideas, bugs and follow-ups here, one per line; curation turns them into backlog entries and issues.";
