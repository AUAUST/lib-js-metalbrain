import { array, nonEmpty, pipe, string } from "valibot";

import { declare, unset } from "@auaust/nexus/options";

import { declareRepositories } from "#metalbrain/github/config/declarers/declareRepositories.ts";
import { labelsSchema } from "#metalbrain/github/config/schemas/labelsSchema.ts";
import { repositorySchema } from "#metalbrain/github/config/schemas/repositorySchema.ts";

/**
 * Declares the options on a project's GitHub repositories, for a host to
 * compose into its config.
 */
export function declareGithubOptions() {
  return {
    repository: declare(repositorySchema, {
      description: "The current repository, as `owner/repo` or a GitHub URL.",
      optional: unset("the one Git's `origin` remote names"),
    }),
    repositories: declareRepositories(),
    labels: declare(labelsSchema, {
      merge: {
        kind: "tree",
      },
      description: "Labels of the current repository, by name: a description, or `{ description, color }`. `metalbrain github labels sync` applies them.",
      optional: {
        value: {},
      },
    }),
    owners: declare(array(pipe(string(), nonEmpty())), {
      description: "GitHub users and organizations whose repositories agents may write to.",
      optional: unset("the owner of the current repository"),
    }),
  };
}
