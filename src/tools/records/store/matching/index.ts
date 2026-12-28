// @barrel types
export type * from "#tools/records/store/matching/types";
// @end

// @barrel utils
export { createLiteralLeaf } from "#tools/records/store/matching/utils/createLiteralLeaf.ts";
export { createRegexLeaf } from "#tools/records/store/matching/utils/createRegexLeaf.ts";
export { createTextQuery } from "#tools/records/store/matching/utils/createTextQuery.ts";
export { matchTiered } from "#tools/records/store/matching/utils/matchTiered.ts";
export { normalizeText } from "#tools/records/store/matching/utils/normalizeText.ts";
export { parseQuery } from "#tools/records/store/matching/utils/parseQuery.ts";
export { prepareDocuments } from "#tools/records/store/matching/utils/prepareDocuments.ts";
export { prepareText } from "#tools/records/store/matching/utils/prepareText.ts";
export { rankDocuments } from "#tools/records/store/matching/utils/rankDocuments.ts";
export { weighLeaf } from "#tools/records/store/matching/utils/weighLeaf.ts";
// @end
