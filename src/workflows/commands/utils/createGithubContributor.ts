import { siteVersion, type Contributor } from "#instructions";
import { githubSites } from "#tools/github/constants";
import { githubFeature } from "#workflows/commands/constants";

/**
 * What metalbrain's Git and GitHub tooling contributes: the sites it reaches.
 */
export function createGithubContributor(): Contributor {
  return {
    name: githubFeature,
    contributes: {
      "agents.sites": {
        version: siteVersion,
        entries: [{ name: "github", hosts: githubSites }],
      },
    },
  };
}
