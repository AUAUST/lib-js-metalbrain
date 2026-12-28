import { array, record, string, union } from "valibot";

import { declare } from "@auaust/nexus/options";

export const factsSchema = declare(
  record(string(), record(string(), union([string(), array(string())]))),
  {
    description: [
      "What the project states of the facts the packages in `extensions` declare for their instructions, by package, then by fact, a text or a list as each holds.",
      'Such as `{ "@acme/ui": { "components-folder": "src/ui" } }`; a function computes them, to share a value another tool\'s config holds.',
      "A fact left out takes the default its package declares, or stays unstated.",
    ],
    optional: {
      value: {},
    },
  },
);
