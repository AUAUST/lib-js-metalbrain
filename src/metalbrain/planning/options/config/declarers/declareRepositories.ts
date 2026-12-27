import { pipe, rawCheck, regex, string } from "valibot";

import {
  declare,
  declareRecord,
  renderOptionPath,
} from "@auaust/nexus/options";
import { isPlainObject } from "@auaust/toolkit";
import { entries } from "@auaust/toolkit/object";

import { isSlug } from "#foundation/references";
import { registeredRepositorySchema } from "#metalbrain/planning/options/config/schemas/registeredRepositorySchema.ts";
import { repositorySchema } from "#metalbrain/planning/options/config/schemas/repositorySchema.ts";

/**
 * Declares the repositories reached by short name, each written before 0.2.0
 * as its name or URL alone.
 */
export function declareRepositories() {
  const repositories = declareRecord(
    pipe(string(), regex(/^[^/]+$/u)),
    declare(registeredRepositorySchema, {
      merge: {
        kind: "tree",
      },
      former: [
        {
          schema: repositorySchema,
          upgrade(repository, path) {
            return {
              lacks: {
                fact: `the visibility of \`${String(repository)}\`, as \`{ repository: "${String(repository)}", visibility: "private" | "public" }\``,
                statedIn: renderOptionPath([...path, "visibility"]),
              },
            };
          },
        },
      ],
    }),
    {
      description: [
        "Repositories reached by short name, each `{ repository, visibility }`: `owner/repo` or a GitHub URL, and whether it is `private` or `public`; `false` drops one.",
        "The current repository states its visibility here too. A public repository's texts may reference, among the repositories of `github.owners`, only those stated public, and the snapshot and planning sheet of a repository not stated private hold the labels of no other one not stated public.",
        "Every `--repo` option accepts a short name.",
      ],
      optional: {
        value: {},
      },
    },
  );

  // @debt checks each name with its member in the schema, as `declareRecord` does so only at resolve, whose refusal hides every later one
  return {
    ...repositories,
    schema: pipe(
      repositories.schema,
      rawCheck(({ dataset, addIssue }) => {
        const repositories: unknown = dataset.value;

        if (!isPlainObject(repositories)) {
          return;
        }

        for (const [short, repository] of entries(repositories)) {
          if (repository !== false && !isSlug(short)) {
            addIssue({
              message: `Short name \`${short}\` cannot be read in a reference such as \`<short>.12\`: use lowercase letters and digits separated by single hyphens`,
            });
          }
        }
      }),
    ),
  };
}
