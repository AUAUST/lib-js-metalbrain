import { boolean } from "valibot";

import { declare } from "@auaust/nexus/options";

import { declareContractNames } from "#metalbrain/contract/config/declarers/declareContractNames.ts";
import { parseManifestRepository } from "#metalbrain/github";

/**
 * Declares the options planning acts on, for a host to compose into its config.
 */
export function declarePlanningOptions({
  sheetCommand,
  planningDefault = "off",
}: {
  /**
   * The host's command generating the planning sheet, which the descriptions name.
   */
  readonly sheetCommand: string;

  /**
   * When the host turns planning on by itself, in the words the option's
   * description gives it.
   */
  readonly planningDefault?: string;
}) {
  return {
    planning: declare(boolean(), {
      description: "Turns GitHub planning on: the snapshot, the planning sheet and the issue skills.",
      optional: {
        explain: planningDefault,
        compute(context: {
          readonly repository: string | { url: string } | undefined;
        }) {
          return parseManifestRepository(context.repository) !== undefined;
        },
      },
    }),
    contract: declareContractNames(sheetCommand),
  };
}
