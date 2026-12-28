import type { Prices } from "#hooks/types/Prices.ts";
import type { TierCondition } from "#hooks/types/TierCondition.ts";

export interface PriceTier {
  readonly name: string;
  readonly condition: TierCondition;
  readonly prices: Prices;
}
