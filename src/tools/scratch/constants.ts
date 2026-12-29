/**
 * Suffix of a scratch copy's record in its session's stats directory, holding a
 * dot more than a run file's, which readers of runs skip.
 */
export const scratchRecordSuffix = ".scratch.json";

/**
 * Free bytes a volume keeps for a scratch copy to be created on it: room for
 * swap and an install.
 */
export const freeSpaceFloor = 10_000_000_000;
