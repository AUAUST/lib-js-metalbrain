import { array, pipe, regex, string } from "valibot";

import { declare, declareObject, unset } from "@auaust/nexus/options";
import { toArray } from "@auaust/toolkit/array";

import { globsSchema } from "#foundation/validation";
import { scratchpadFile } from "#metalbrain/backlog/constants";
import { declareClaudeOptions } from "#metalbrain/claude";
import { extensionsSchema } from "#metalbrain/config/config/schemas/extensionsSchema.ts";
import { factsSchema } from "#metalbrain/config/config/schemas/factsSchema.ts";
import { hostSchema } from "#metalbrain/config/config/schemas/hostSchema.ts";
import { instructionsSchema } from "#metalbrain/config/config/schemas/instructionsSchema.ts";
import { declarePlanningOptions, repositorySchema } from "#metalbrain/github";
import { declareAgentOptions } from "#metalbrain/runtimes";

export const metalbrainSchema = declareObject(
  {
    ...declareAgentOptions({ transientDefault: [scratchpadFile] }),
    ...declareClaudeOptions(),
    localFiles: declare(globsSchema, {
      description: "Every file kept local to a checkout beside what Git ignores, in project-root-relative .gitignore syntax, which no lasting text may cite.",
      optional: unset(
        "metalbrain's own, under `.ai/`: issue drafts, handoffs and reports, which a list replaces",
      ),
      adjust(input) {
        return toArray(input);
      },
    }),
    foreignDirectives: declare(
      array(
        pipe(
          string(),
          regex(/^[^@\s]+$/u, "Expected a directive's name, without `@`"),
        ),
      ),
      {
        description: "Names, without `@`, of the directives and line markers other tools fill or own in instruction files, left as they are; any other directive that is not metalbrain's fails.",
        optional: { value: [] },
      },
    ),
    github: declareObject(
      {
        repository: declare(repositorySchema, {
          description: "The current repository, as `owner/repo` or a GitHub URL.",
          optional: unset("the one Git's `origin` remote names"),
        }),
        ...declarePlanningOptions({ sheetCommand: "metalbrain sync" }),
      },
      {
        description: "The GitHub repositories agents work with, and issue planning.",
        optional: true,
      },
    ),
    extensions: extensionsSchema,
    facts: factsSchema,
    instructions: instructionsSchema,
    host: hostSchema,
  },
  {
    optional: true,
  },
);
