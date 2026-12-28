import type { Finding as ExtensionFinding } from "@auaust/nexus/extensions";
import type { Finding as OptionFinding } from "@auaust/nexus/options";

/**
 * What metalbrain accepts of a project's options and extensions though its user
 * may have to act on it.
 */
export type ProjectFinding = Pick<
  ExtensionFinding | OptionFinding,
  "key" | "severity" | "message" | "source"
>;
