// @debt a domain named like the `data` environment it resolves files of; `foundation/filesystem` or a `package`-named domain would read less ambiguously
// @barrel operations
export { findInstalledManifest } from "#foundation/data/operations/findInstalledManifest.ts";
export { findInstalledPackage } from "#foundation/data/operations/findInstalledPackage.ts";
export { listDataFiles } from "#foundation/data/operations/listDataFiles.ts";
// @end

// @barrel types
export type * from "#foundation/data/types";
// @end
