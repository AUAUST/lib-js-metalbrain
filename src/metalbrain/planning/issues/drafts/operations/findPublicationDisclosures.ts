import { resolveReferenceRepository } from "#metalbrain/planning/issues/drafts/utils/resolveReferenceRepository.ts";
import type {
  Publication,
  Resplit,
} from "#metalbrain/planning/issues/drafts/types";

/**
 * Why the disclosure policy refuses what publishing adds to the drafts' own
 * texts: the ancestors their headers link, and the lines `resplits` log on Plans.
 */
export async function findPublicationDisclosures(
  { host: { disclosure }, context, drafts }: Publication,
  resplits: readonly Resplit[],
): Promise<readonly string[]> {
  const lines: string[] = [];

  for (const { stem, ancestors, access } of drafts) {
    const refusal = await disclosure.findRefusal(
      "its header",
      {
        links: ancestors.map((reference) => {
          return {
            reference,
            repository: resolveReferenceRepository(reference, context),
          };
        }),
      },
      access.repository,
    );

    if (refusal !== undefined) {
      lines.push(`${stem}: ${refusal}`);
    }
  }

  for (const { draft, plan, reason } of resplits) {
    const { stem, access } = draft;

    const refusal = await disclosure.findRefusal(
      `the re-split logged on ${plan}`,
      {
        text: reason,
        links: [{ reference: stem, repository: access.repository }],
      },
      resolveReferenceRepository(plan, context),
    );

    if (refusal !== undefined) {
      lines.push(`${stem}: ${refusal}`);
    }
  }

  return lines;
}
