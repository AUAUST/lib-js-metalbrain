import { modelFactsFile } from "#hooks/constants";
import { readShippedJson } from "#hooks/operations/readShippedJson.ts";
import { parseModelFacts } from "#hooks/utils/parseModelFacts.ts";
import type { ModelFacts } from "#hooks/types";

/**
 * Reads the model facts the package ships, failing when they do not
 * match their schema.
 */
export async function readModelFacts(): Promise<ModelFacts> {
  return parseModelFacts(await readShippedJson(modelFactsFile));
}
