import { parseWorkReference } from "#foundation/references";
import { resolveStem, type StemContext } from "#tools/planning/reads";

/**
 * The repository of the issue or draft `reference` names.
 *
 * @throws {Error} When it names neither, or an unknown repository.
 */
export function resolveReferenceRepository(
  reference: string,
  context: StemContext,
): string {
  const parsed = parseWorkReference(reference);

  if (parsed === undefined) {
    throw new Error(`${reference} is not a reference`);
  }

  return resolveStem(parsed, context).repository;
}
