import type {
  DocumentReference,
  InstructionDocument,
} from "#metalbrain/instructions/form";
import type { PublishedDocument } from "#metalbrain/instructions/types";

/**
 * The document a reference names among those `published`, by its current name
 * before a former one.
 */
export function findPublishedDocument(
  published: readonly PublishedDocument[],
  { package: owner, document: name }: DocumentReference,
): InstructionDocument | undefined {
  const own = published.filter((candidate) => candidate.package === owner);

  const found = (
    own.find(({ names }) => names[0] === name) ??
    own.find(({ names }) => names.includes(name))
  );

  return found?.document;
}
