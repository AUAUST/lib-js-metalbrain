import type { MessageTokens } from "#hooks/types/MessageTokens.ts";

/**
 * Dollars per million tokens of each kind.
 */
export type Prices = { readonly [Kind in keyof MessageTokens]: number };
