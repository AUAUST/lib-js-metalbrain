import { isBacklogEntryId } from "#metalbrain/backlog";
import { createIssueParser } from "#metalbrain/runtimes";

/**
 * The readers of a brief's `Issue:` lines in `acme/project`, which registers no
 * repository, and of its `Backlog:` lines.
 */
export const briefReaders = {
  parseIssue: createIssueParser({
    repository: () => Promise.resolve("acme/project"),
    registry: () => Promise.resolve(new Map()),
  }),
  isBacklogEntry: isBacklogEntryId,
};
