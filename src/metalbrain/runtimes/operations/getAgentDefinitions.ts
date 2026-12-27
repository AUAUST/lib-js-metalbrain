import { validate } from "#foundation/validation";
import { agentSchema } from "#metalbrain/runtimes/config/schemas/agentSchema.ts";
import type { InstructionRegistry } from "#metalbrain/instructions";
import type { AgentDefinition } from "#metalbrain/runtimes/types";

/**
 * The active agents of the registry, in its order, each with its body's
 * file and reference.
 *
 * @throws {Error} An agent states an effort, thoroughness or ceiling none takes.
 */
export function getAgentDefinitions(
  instructions: InstructionRegistry,
): readonly AgentDefinition[] {
  const definitions: AgentDefinition[] = [];

  for (const { entry, active, source, reference } of instructions) {
    if (entry.kind !== "agent" || !active) {
      continue;
    }

    validate(agentSchema, entry, `Agent "${entry.name}" entry`);

    definitions.push({
      entry,
      source,
      reference,
    });
  }

  return definitions;
}
