import { array } from "valibot";

import { declare } from "@auaust/nexus/options";

import { statedLogSchema } from "#instructions";

export const logsSchema = declare(array(statedLogSchema), {
  description: [
    "The logs agents keep beside metalbrain's own, each under a command group of its name.",
    "An `observation` log keeps its entries in `.ai/<name>.yml`; a `work` log takes the backlog's commands and keeps its categories in `.ai/<name>/`, entries merging only within one under `groupsApart`.",
    "`prefix` opens its entry IDs; `closing` names the events closing an entry, each with its meaning, one of which `close` then requires.",
  ],
  optional: { value: [] },
});
