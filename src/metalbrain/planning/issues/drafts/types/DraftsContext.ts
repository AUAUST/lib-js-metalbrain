import type { GithubSnapshot } from "#metalbrain/planning/issues/api";
import type { ContractNames } from "#metalbrain/planning/issues/contract";
import type { StemContext } from "#metalbrain/planning/issues/reads";
import type { WordCaps } from "#metalbrain/profile";

export interface DraftsContext extends StemContext {
  readonly snapshot: GithubSnapshot;
  readonly contractNames: ContractNames;
  readonly wordCaps: WordCaps;
}
