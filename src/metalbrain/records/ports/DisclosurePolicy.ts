import type { RepositoryMention } from "#foundation/references";

/**
 * Tells which repositories a text may reference by the visibility of the one it
 * is written to, the current one unless `target` names another.
 */
export interface DisclosurePolicy {
  /**
   * Why `subject` may not be written to `target`: its `text`, or a `link` it
   * publishes, references a repository a public one may not, or nothing states
   * whether `target` is public; `undefined` when it may be written.
   */
  findRefusal(
    subject: string,
    named: {
      readonly text?: string | undefined;
      readonly links?: readonly RepositoryMention[];
    },
    target?: string,
  ): Promise<string | undefined>;
  /**
   * The current repository as a text of `target` may name it, `undefined` when
   * it must stay unnamed there.
   *
   * @throws {Error} When nothing states a visibility the answer depends on.
   */
  nameOrigin(target: string): Promise<string | undefined>;
}
