import type { AgentCacheLoss } from "#runtimes/types/AgentCacheLoss.ts";
import type { AgentCallGaps } from "#runtimes/types/AgentCallGaps.ts";
import type { AgentCompaction } from "#runtimes/types/AgentCompaction.ts";
import type { AgentLargestResult } from "#runtimes/types/AgentLargestResult.ts";
import type { AgentModelUsage } from "#runtimes/types/AgentModelUsage.ts";
import type { AgentResultTotals } from "#runtimes/types/AgentResultTotals.ts";

/**
 * What an agent run consumed, and the call patterns behind its cost, summarized
 * from its transcript.
 */
export interface AgentUsage {
  readonly started?: string;
  readonly ended?: string;
  // @debt `turns` counts API calls, not user turns, and `AgentRun.stops` counts stop events: names that mislead readers of the stats
  readonly turns: number;
  readonly tools: Readonly<Record<string, number>>;
  readonly models: readonly AgentModelUsage[];
  readonly startContext: number;
  readonly peakContext: number;
  readonly results?: Readonly<Record<string, AgentResultTotals>>;
  readonly largestResults?: readonly AgentLargestResult[];
  readonly thinking?: number;
  readonly batched?: number;
  readonly gaps?: AgentCallGaps;
  readonly ttl5m?: AgentCacheLoss;
  readonly misses?: AgentCacheLoss;
  readonly compactions?: readonly AgentCompaction[];
}
