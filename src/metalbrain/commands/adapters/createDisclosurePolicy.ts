import { once } from "@auaust/toolkit/function";

import {
  findRepositoryReferences,
  findShortName,
} from "#foundation/references";
import { createProjectRepositoryReader } from "#metalbrain/commands/adapters/createProjectRepositoryReader.ts";
import { resolveOwners } from "#metalbrain/github";
import type { ProjectSource } from "#metalbrain/commands/ports";
import type { DisclosurePolicy } from "#metalbrain/texts";

/**
 * The disclosure policy of `source`'s project, from the visibilities
 * `github.repositories` states: a public repository may reference, among the
 * repositories of `github.owners` and the registered ones, those stated public.
 */
export function createDisclosurePolicy(
  source: ProjectSource,
): DisclosurePolicy {
  const git = createProjectRepositoryReader(source);

  const option = source.describeOption("github.repositories");

  const load = once(async () => {
    const {
      owners: configured,
      repositories,
      visibilities,
    } = await source.loadGithub();

    const [current, registry, owners] = await Promise.all([
      git.readRepository(source.root),
      repositories(),
      resolveOwners({
        git,
        root: source.root,
        configured,
      }),
    ]);

    function findVisibility(repository: string) {
      return visibilities.get(repository.toLowerCase());
    }

    const owned = new Set(owners.map((owner) => owner.toLowerCase()));

    return {
      current,
      registry,
      findVisibility,
      isWithheldFrom(written: string | undefined, repository: string) {
        const owner = repository.toLowerCase().split("/")[0] ?? "";

        return (
          repository.toLowerCase() !== written?.toLowerCase() &&
          (written === undefined || findVisibility(written) !== "private") &&
          findVisibility(repository) !== "public" &&
          (owned.has(owner) ||
            findShortName(repository, registry) !== undefined)
        );
      },
    };
  });

  function describeUnstated(repository: string | undefined) {
    return repository === undefined
      ? `nothing states the current repository: set ${source.describeOption("github.repository")}`
      : `nothing states whether ${repository} is private or public: register it with its \`visibility\` in ${option}`;
  }

  return {
    async findRefusal(subject, { text = "", links = [] }, target) {
      const {
        current,
        registry,
        findVisibility,
        isWithheldFrom,
      } = await load();

      const written = target ?? current;

      const withheld = [
        ...findRepositoryReferences(text, registry),
        ...links,
      ].filter(({ repository }) => isWithheldFrom(written, repository));

      if (withheld.length === 0) {
        return;
      }

      const visibility = written === undefined
        ? undefined
        : findVisibility(written);

      const names = [
        ...new Set(withheld.map(({ reference }) => `\`${reference}\``)),
      ].join(", ");

      return visibility === undefined
        ? `${subject} references ${names}, and ${describeUnstated(written)}`
        : `${subject} references ${names}, not stated public, while ${written} is: everyone will read this text. Restate it as a generic symptom, telling nothing of the private project it comes from; only when a named repository really is public, state \`visibility: "public"\` for it in ${option}`;
    },
    async isWithheld(repository) {
      const { current, isWithheldFrom } = await load();

      return isWithheldFrom(current, repository);
    },
    async nameOrigin(target) {
      const { current, findVisibility } = await load();

      const origin = current === undefined
        ? undefined
        : findVisibility(current);

      const visibility = findVisibility(target);

      if (origin === "public" || visibility === "private") {
        return current;
      }

      if (origin === undefined || visibility === undefined) {
        throw new Error(
          `the origin of a write to ${target} cannot be judged: ${describeUnstated(origin === undefined ? current : target)}`,
        );
      }
    },
  };
}
