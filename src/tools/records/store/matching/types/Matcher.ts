import type { PreparedText } from "#tools/records/store/matching/types/PreparedText.ts";
import type { QueryLeaf } from "#tools/records/store/matching/types/QueryLeaf.ts";

export type Matcher = (leaf: QueryLeaf, field: PreparedText) => number;
