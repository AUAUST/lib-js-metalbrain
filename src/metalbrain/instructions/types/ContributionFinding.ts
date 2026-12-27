import type { Finding } from "@auaust/nexus/extensions";

/**
 * What is left out or ignored of what a project's packages contribute.
 */
export type ContributionFinding = Pick<
  Finding,
  "key" | "message" | "severity" | "source"
>;
