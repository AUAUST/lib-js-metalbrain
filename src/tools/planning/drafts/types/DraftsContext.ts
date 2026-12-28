import type { WordCaps } from "#project/profile";
import type { GithubSnapshot } from "#tools/github";
import type { ContractNames } from "#tools/planning/contract";
import type { StemContext } from "#tools/planning/reads";

export interface DraftsContext extends StemContext {
  readonly snapshot: GithubSnapshot;
  readonly contractNames: ContractNames;
  readonly wordCaps: WordCaps;
}
