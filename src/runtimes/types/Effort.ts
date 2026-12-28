import type { efforts } from "#runtimes/constants";

/**
 * Reasoning effort an agent definition requests.
 */
export type Effort = (typeof efforts)[number];
