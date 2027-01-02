import { listDistinctOrigins } from "#instructions/utils/listDistinctOrigins.ts";
import { readPackageName } from "#instructions/utils/readPackageName.ts";
import type {
  InstructionRegistry,
  PublishedDocument,
} from "#instructions/types";

/**
 * Where the package `owner` ships its texts, by what it publishes and registers.
 */
export function listTextOrigins(
  owner: string,
  {
    instructions,
    published,
  }: {
    readonly instructions: InstructionRegistry;
    readonly published: readonly PublishedDocument[];
  },
): readonly URL[] {
  const origins = [
    ...published.filter((document) => document.package === owner),
    ...instructions.filter(({ reference }) => {
      return readPackageName(reference) === owner;
    }),
  ].map(({ origin }) => origin);

  return listDistinctOrigins(origins);
}
