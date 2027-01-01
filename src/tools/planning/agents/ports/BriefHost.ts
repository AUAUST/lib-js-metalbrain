import type { ReferenceContext } from "#foundation/references";
import type { InstructionRegistry } from "#instructions";
import type { IssueCheckout } from "#tools/planning/contract";
import type { PlanningHost } from "#tools/planning/host";

/**
 * What checking an agent's brief reads of the checkout it is sent to, each part
 * loaded only once the brief needs it.
 */
export interface BriefHost {
  /**
   * The registry the project's agent files are generated from.
   */
  loadInstructions(): Promise<InstructionRegistry>;
  /**
   * The context the brief's issue references resolve in.
   */
  loadReferences(): Promise<ReferenceContext>;
  /**
   * Planning's host, by the options of the checkout dispatching the agent.
   */
  loadPlanning(): Promise<PlanningHost>;
  /**
   * The checkouts whose commits count for the brief's issues.
   */
  loadCheckouts(): Promise<readonly IssueCheckout[]>;
}
