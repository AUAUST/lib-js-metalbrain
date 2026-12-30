import type { Package } from "@auaust/nexus/extensions";

import { siteVersion, type Contributor } from "#instructions";
import { githubSites } from "#tools/github/constants";
import { githubFeature } from "#workflows/commands/constants";

/**
 * What metalbrain's Git and GitHub tooling contributes: the sites it reaches.
 */
export function createGithubContributor({
  name,
  version,
}: Required<Package>): Contributor {
  return {
    name: githubFeature,
    package: {
      name,
      version,
    },
    contributes: {
      "agents.sites": {
        version: siteVersion,
        entries: [
          {
            package: name,
            name: "github",
            hosts: githubSites,
          },
        ],
      },
    },
  };
}
