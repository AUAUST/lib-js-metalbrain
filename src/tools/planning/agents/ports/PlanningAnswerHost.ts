import type { CitationPolicy } from "#project/texts";
import type { BriefHost } from "#tools/planning/agents/ports/BriefHost.ts";
import type { Directory } from "#types";

/**
 * What planning's answers to the events of a run read of the project holding a
 * directory, each part loaded only once an answer needs it.
 */
export interface PlanningAnswerHost {
  /**
   * What checking a brief sent from `directory` reads.
   */
  loadBriefHost(directory: Directory): Promise<BriefHost>;
  /**
   * Which paths issue writes may cite.
   */
  loadCitations(directory: Directory): Promise<CitationPolicy>;
}
