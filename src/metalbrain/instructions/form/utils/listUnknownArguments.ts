import type { FactPart } from "#metalbrain/instructions/form/types";
import type { FactDeclaration } from "#metalbrain/profile";

/**
 * The arguments given to a fact that its declaration does not take, or that name
 * no registered agent once it takes agents.
 */
export function listUnknownArguments(
  { args = [] }: FactPart,
  { args: known = [] }: FactDeclaration,
  registersAgent: (name: string) => boolean,
): readonly string[] {
  return args.filter((arg) => {
    return known === "agents" ? !registersAgent(arg) : !known.includes(arg);
  });
}
