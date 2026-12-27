import {
  integer,
  looseObject,
  minValue,
  number,
  optional,
  picklist,
  pipe,
} from "valibot";

import { thoroughnessLevels } from "#metalbrain/hooks";
import { efforts } from "#metalbrain/runtimes/constants";

const effortSchema = picklist(efforts);

// @debt validates an agent registry entry, which no option declares, so it sits outside its role's contract
/**
 * What an agent's entry states in the vocabularies its slot leaves unchecked.
 */
export const agentSchema = looseObject({
  effort: optional(effortSchema),
  // @debt the keys restate the `complexity` option meanings the GitHub issue contract owns.
  efforts: optional(
    looseObject({
      trivial: optional(effortSchema),
      involved: optional(effortSchema),
      complex: optional(effortSchema),
    }),
  ),
  thoroughness: optional(picklist(thoroughnessLevels)),
  ceiling: optional(pipe(number(), integer(), minValue(1))),
});
