/**
 * Whether the value of a brief's `Backlog:` line names a log entry, whichever
 * log its prefix is of: a moved entry keeps its ID, and a closed one is in none.
 */
export type WorkEntryCheck = (value: string) => boolean;
