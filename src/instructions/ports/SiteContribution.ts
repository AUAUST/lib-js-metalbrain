import type { EntryShape } from "@auaust/nexus/extensions";

/**
 * A contribution to the `agents.sites` slot: sites the commands agents run may
 * reach from a sandbox. Anything such a command reads can be sent to them, so
 * state only those the contributor's own tools or documentation need.
 */
export interface SiteContribution extends EntryShape {
  /**
   * Name of the package stating the entry, within which `name` is unique.
   */
  readonly package: string;
  /**
   * What the sites are for, which a project chooses them by.
   */
  readonly name: string;
  /**
   * Hosts, or `*.example.com` for every host below a domain, each with
   * an optional port.
   */
  readonly hosts: readonly string[];
}
