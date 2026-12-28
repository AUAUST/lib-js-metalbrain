import {
  array,
  looseObject,
  object,
  string,
  type GenericSchema,
} from "valibot";

import { declare, unset } from "@auaust/nexus/options";

import { directorySchema } from "#foundation/validation";
import type { ProjectInstructions } from "#metalbrain/instructions";

const optionSchema = object({
  texts: directorySchema,
  version: string(),
  entries: array(looseObject({ kind: string(), name: string() })),
}) as unknown as GenericSchema<unknown, ProjectInstructions>;

export const instructionsSchema = declare(optionSchema, {
  description: [
    "The project's own agents, skills, rules and sections: the `version` and `entries` a package's `./agents` export states, and the directory of their `texts`, each kind in its own, such as `rules/`.",
    "Sync installs each, and removes what an entry no longer stated installed; a file written by hand in its place stays, and is named.",
    "A name metalbrain or a listed package takes is refused. A project that is also a package states what it ships in `./agents`, and lists itself in `extensions` to use it.",
  ],
  optional: unset("none"),
});
