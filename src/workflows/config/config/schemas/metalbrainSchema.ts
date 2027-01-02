import { array, pipe, regex, string } from "valibot";

import { declare, declareObject, unset } from "@auaust/nexus/options";
import { toArray } from "@auaust/toolkit/array";

import { globsSchema } from "#foundation/validation";
import { declareClaudeOptions } from "#harnesses/claude";
import { declareAgentOptions } from "#runtimes";
import { declareGithubOptions } from "#tools/github";
import { declarePlanningOptions } from "#tools/planning/options";
import { scratchpadFile } from "#tools/records/backlog/constants";
import { extensionsSchema } from "#workflows/config/config/schemas/extensionsSchema.ts";
import { factsSchema } from "#workflows/config/config/schemas/factsSchema.ts";
import { hostSchema } from "#workflows/config/config/schemas/hostSchema.ts";
import { instructionsSchema } from "#workflows/config/config/schemas/instructionsSchema.ts";
import { logsSchema } from "#workflows/config/config/schemas/logsSchema.ts";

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
        ...declareGithubOptions(),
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
    logs: logsSchema,
    host: hostSchema,
  },
  {
    optional: true,
  },
);
