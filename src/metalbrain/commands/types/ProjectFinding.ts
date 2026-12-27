import type { Finding } from "@auaust/nexus/extensions";

/**
 * What metalbrain accepts of a project's extensions though its user may
 * have to act on it.
 */
export type ProjectFinding = Pick<Finding, "key" | "severity" | "message">;
