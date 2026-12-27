import type { AgentEntry, InstructionText } from "#metalbrain/instructions";

/**
 * An active agent of the instruction registry with its body's text and reference,
 * which a skill sharing the body also names.
 */
export interface AgentDefinition {
  readonly entry: AgentEntry;
  readonly text: InstructionText;
  readonly reference: string;
}
