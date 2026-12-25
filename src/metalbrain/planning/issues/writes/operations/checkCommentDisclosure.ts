import type { RepositoryMention } from "#foundation/references";
import type { DisclosurePolicy } from "#metalbrain/records";

/**
 * Fails when what is written to the issue `reference` names, of `repository`,
 * references what `disclosure` refuses there: the comment `text` or `links`.
 */
export async function checkCommentDisclosure(
  disclosure: DisclosurePolicy,
  reference: string,
  repository: string,
  named: {
    readonly text: string | undefined;
    readonly links?: readonly RepositoryMention[];
  },
): Promise<void> {
  const refusal = await disclosure.findRefusal("the write", named, repository);

  if (refusal !== undefined) {
    throw new Error(`${reference}: ${refusal}`);
  }
}
