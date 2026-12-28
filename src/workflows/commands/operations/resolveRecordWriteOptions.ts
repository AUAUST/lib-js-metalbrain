import { isNumber } from "@auaust/toolkit";

import { createCitationPolicy } from "#workflows/commands/adapters/createCitationPolicy.ts";
import { createDisclosurePolicy } from "#workflows/commands/adapters/createDisclosurePolicy.ts";
import type { RecordKind, RecordWriteOptions } from "#tools/records/store";
import type { ProjectSource } from "#workflows/commands/ports";

/**
 * What `source`'s project checks an entry of `kind` against: the word cap the
 * kind names and the project's citation and disclosure policies.
 *
 * @throws {Error} When the source holds no word cap of that name.
 */
export async function resolveRecordWriteOptions(
  source: ProjectSource,
  kind: RecordKind,
): Promise<RecordWriteOptions> {
  const { wordCaps } = await source.loadAgents();

  const wordCap = new Map(Object.entries(wordCaps)).get(kind.wordCap);

  if (!isNumber(wordCap)) {
    throw new Error(
      `No word cap "${kind.wordCap}" bounds the ${kind.name} records`,
    );
  }

  return {
    wordCap,
    citations: createCitationPolicy(source),
    disclosure: createDisclosurePolicy(source),
  };
}
