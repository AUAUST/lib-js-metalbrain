// @barrel utils
export { createEntryLocator } from "#foundation/filesystem/utils/createEntryLocator.ts";
export { createGlobMatcher } from "#foundation/filesystem/utils/createGlobMatcher.ts";
export { formatSyncResult } from "#foundation/filesystem/utils/formatSyncResult.ts";
export { isMissingError } from "#foundation/filesystem/utils/isMissingError.ts";
export { isWithin } from "#foundation/filesystem/utils/isWithin.ts";
export { joinLocated } from "#foundation/filesystem/utils/joinLocated.ts";
export { relativeWithin } from "#foundation/filesystem/utils/relativeWithin.ts";
export { resolve } from "#foundation/filesystem/utils/resolve.ts";
export { resolveWithin } from "#foundation/filesystem/utils/resolveWithin.ts";
export { toPosixPath } from "#foundation/filesystem/utils/toPosixPath.ts";
// @end

// @barrel apis
export type * from "#foundation/filesystem/apis";
// @end

// @barrel operations
export { readTextFile } from "#foundation/filesystem/operations/readTextFile.ts";
// @end

// @barrel factories
export { createFilesystem } from "#foundation/filesystem/factories/createFilesystem.ts";
// @end
