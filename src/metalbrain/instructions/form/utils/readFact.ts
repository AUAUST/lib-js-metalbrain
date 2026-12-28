import { metalbrainPackage } from "#metalbrain/instructions/constants";
import { readMetalbrainFact } from "#metalbrain/instructions/form/utils/readMetalbrainFact.ts";
import type { FactPart } from "#metalbrain/instructions/form/types";
import type { FactValue, MetalbrainProfile } from "#metalbrain/profile";

/**
 * What the project states of a fact, of metalbrain or of another package, or its
 * default; none when it is unstated.
 *
 * @throws {Error} The fact is metalbrain's, and it or an argument is unknown.
 */
export function readFact(
  fact: FactPart,
  project: Omit<Parameters<typeof readMetalbrainFact>[1], "profile"> & {
    readonly profile: MetalbrainProfile;
  },
): FactValue | undefined {
  return fact.package === metalbrainPackage
    ? readMetalbrainFact(fact, project)
    : project.profile.facts.get(fact.package)?.get(fact.name)?.value;
}
