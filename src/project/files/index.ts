// @barrel ports
export type * from "#project/files/ports";
// @end

// @barrel utils
export { isMissingError } from "#project/files/utils/isMissingError.ts";
export { isWithin } from "#project/files/utils/isWithin.ts";
export { relativeWithin } from "#project/files/utils/relativeWithin.ts";
export { resolveWithin } from "#project/files/utils/resolveWithin.ts";
// @end

// @barrel operations
export { pathExists } from "#project/files/operations/pathExists.ts";
export { readTextFile } from "#project/files/operations/readTextFile.ts";
export { writeFileAtomically } from "#project/files/operations/writeFileAtomically.ts";
// @end
