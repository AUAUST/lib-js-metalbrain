import type { AgentEntry } from "#instructions/ports/AgentEntry.ts";
import type { GuideEntry } from "#instructions/ports/GuideEntry.ts";
import type { RuleEntry } from "#instructions/ports/RuleEntry.ts";
import type { SectionEntry } from "#instructions/ports/SectionEntry.ts";
import type { SkillEntry } from "#instructions/ports/SkillEntry.ts";

/**
 * An entry of the instruction registry, which built-ins pre-register and
 * extensions extend.
 */
export type InstructionEntry =
  | SectionEntry
  | RuleEntry
  | SkillEntry
  | AgentEntry
  | GuideEntry;
