import { createIssueParser } from "#runtimes";
import { isRecordId } from "#tools/records/store";

/**
 * The readers of a brief's `Issue:` lines in `acme/project`, which registers no
 * repository, and of its `Backlog:` lines.
 */
export const briefReaders = {
  parseIssue: createIssueParser({
    repository: () => Promise.resolve("acme/project"),
    registry: () => Promise.resolve(new Map()),
  }),
  isWorkEntry: isRecordId,
};
