import type {
  InstructionRegistry,
  PublishedDocument,
} from "#instructions/types";

/**
 * Every document the definitions of the registry may name.
 *
 * @throws {Error} It holds no definition.
 */
export function listRegistryDocuments(
  instructions: InstructionRegistry,
): readonly PublishedDocument[] {
  for (const { text } of instructions) {
    if ("document" in text) {
      return text.published;
    }
  }

  throw new Error(
    "The instruction registry holds no definition, metalbrain's own included",
  );
}
