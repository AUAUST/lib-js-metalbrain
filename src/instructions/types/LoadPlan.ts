import type { Load } from "#instructions/types/Load.ts";

/**
 * What each reader of one runtime loads, one load per reader, activation
 * and section.
 */
export type LoadPlan = readonly Load[];
