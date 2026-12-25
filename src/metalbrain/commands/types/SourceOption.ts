import type { SourceAgents } from "#metalbrain/commands/types/SourceAgents.ts";

/**
 * An option messages tell the user to set, whose place depends on the
 * config stating the project: one on agents, the current repository, or
 * the registered ones.
 */
export type SourceOption =
  | keyof SourceAgents
  | "citations.lasting"
  | "github.repositories"
  | "github.repository";
