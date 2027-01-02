import { array, lazy, type GenericSchema } from "valibot";

import {
  libraryChoicesSchema,
  packageNameSchema,
} from "@auaust/nexus/extensions/schemas";
import { declare } from "@auaust/nexus/options";
import { isPlainObject } from "@auaust/toolkit";

import type { PackageName } from "#types";
import type { ExtensionsOption, PackageChoices } from "#workflows/config/types";

const listedSchema: GenericSchema<
  unknown,
  PackageName | PackageChoices
> = lazy((input): GenericSchema<unknown, PackageName | PackageChoices> => {
  return isPlainObject(input) ? libraryChoicesSchema : packageNameSchema;
});

const optionSchema: GenericSchema<
  unknown,
  ExtensionsOption
> = lazy((input): GenericSchema<unknown, ExtensionsOption> => {
  return isPlainObject(input) ? libraryChoicesSchema : array(listedSchema);
});

export const extensionsSchema = declare(optionSchema, {
  description: [
    "The installed packages contributing agent instructions, each stating them as data in its `./agents` export, or generators of rules in its `./agents/rules` one, and what the project takes of each.",
    'A map states what to take by package, `agents.instructions` and entry name, `*` standing for the others: `{ "@acme/ui": { "agents.instructions": { "skill/theming": false } } }`.',
    "The sites a package lets sandboxed commands reach, stated under `sites` in its `./agents` export, are chosen under `agents.sites`.",
    "The logs a package declares, stated under `logs` in its `./agents` export in the form of the `logs` option, are chosen under `agents.logs`.",
    "Generated rules are chosen under `agents.rules`, by the name of their generator.",
    "Naming an installed package in a map lists it; its own choice beats that of `*`, and everything no choice covers is taken.",
    "`@auaust/metalbrain/planning` names planning's instructions, and the planning sheet under `agents.rules`; `@auaust/metalbrain/github` names the GitHub sites under `agents.sites`.",
  ],
  optional: { value: [] },
});
