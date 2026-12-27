import { literal, picklist, strictObject, union } from "valibot";

import { repositorySchema } from "#metalbrain/planning/options/config/schemas/repositorySchema.ts";

export const registeredRepositorySchema = union(
  [
    strictObject({
      repository: repositorySchema,
      visibility: picklist(["private", "public"]),
    }),
    literal(false),
  ],
  'Expected `{ repository: "<owner>/<repo>", visibility: "private" | "public" }`, or `false`',
);
