import {
  numberSource,
  repositorySource,
} from "#foundation/references/constants";
import type { RepositoryMention } from "#foundation/references/types";

const locatorSource = String.raw`(?:#\d+|@[\da-f]{7,40}\b|/(?:issues|pull)/\d+)?`;

const namePatterns = [
  String.raw`(?:\bgithub(?:\.com)?|\braw\.githubusercontent\.com|\brepos)[/:](?<repository>${repositorySource})${locatorSource}`,
  String.raw`(?<![A-Za-z\d@/.-]|github\.com:)(?<repository>${repositorySource})${locatorSource}`,
].map((source) => {
  return new RegExp(source, "gi");
});

/**
 * Each reference of `text` a reader can resolve to a repository, code included: a
 * full name, alone or before an issue or commit, a GitHub URL, and a short name of
 * `registry` before an issue or draft. Any `<word>/<word>` reads as a full name.
 */
export function findRepositoryReferences(
  text: string,
  registry: ReadonlyMap<string, string>,
): readonly RepositoryMention[] {
  const named = namePatterns.flatMap((pattern) => {
    return [...text.matchAll(pattern)].map(([reference, name = ""]) => {
      const repository = name.replace(/[._]+$/, "").replace(/\.git$/i, "");

      return {
        reference: reference.endsWith(name)
          ? reference.slice(0, reference.length - name.length) + repository
          : reference,
        repository,
      };
    });
  });

  const short = [...registry].flatMap(([name, repository]) => {
    const pattern = new RegExp(
      String.raw`(?<![\w.-])${RegExp.escape(name)}\.(?:${numberSource}(?![\w-]|\.\d)|new-[a-z\d-]+)`,
      "g",
    );

    return [...text.matchAll(pattern)].map(([reference]) => {
      return { reference, repository };
    });
  });

  return [...named, ...short];
}
