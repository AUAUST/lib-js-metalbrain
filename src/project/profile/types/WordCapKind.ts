import type { wordCapKinds } from "#project/profile/constants";

/**
 * Kind of agent-written text with a word cap.
 */
export type WordCapKind = (typeof wordCapKinds)[number];
