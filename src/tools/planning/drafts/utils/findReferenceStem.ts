import { resolveReferenceStem } from "#tools/planning/drafts/utils/resolveReferenceStem.ts";
import type { StemContext } from "#tools/planning/reads";

/**
 * The stem `resolveReferenceStem` gives `reference`; `undefined` when it names
 * no issue or draft of a known repository.
 */
export function findReferenceStem(
  reference: string,
  context: StemContext,
): string | undefined {
  try {
    return resolveReferenceStem(reference, context);
  } catch {
    return;
  }
}
