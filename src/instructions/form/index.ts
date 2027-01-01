// @debt this child re-exports its parent's contribution types only to publish them: the parent as entry would also publish its `constants.ts`, which an internal domain could hold instead
export type {
  AgentEntry,
  AgentRuleGenerator,
  DirectoryDescription,
  GeneratedRule,
  InstructionEntry,
  RuleEntry,
  SectionEntry,
  SiteContribution,
  SkillEntry,
} from "#instructions/ports";
export type { InstructionContribution } from "#instructions/types";

// @barrel operations
export { findDefinitionViolations } from "#instructions/form/operations/findDefinitionViolations.ts";
export { renderDocument } from "#instructions/form/operations/renderDocument.ts";
// @end

// @barrel ports
export type * from "#instructions/form/ports";
// @end

// @barrel types
export type * from "#instructions/form/types";
// @end

// @barrel utils
export { collectReadings } from "#instructions/form/utils/collectReadings.ts";
export { defineDocument } from "#instructions/form/utils/defineDocument.ts";
export { defineFact } from "#instructions/form/utils/defineFact.ts";
export { defineInstruction } from "#instructions/form/utils/defineInstruction.ts";
export { findFact } from "#instructions/form/utils/findFact.ts";
export { findMetalbrainFact } from "#instructions/form/utils/findMetalbrainFact.ts";
export { isDocumentReference } from "#instructions/form/utils/isDocumentReference.ts";
export { joinItems } from "#instructions/form/utils/joinItems.ts";
export { joinPieces } from "#instructions/form/utils/joinPieces.ts";
export { listDefinedTexts } from "#instructions/form/utils/listDefinedTexts.ts";
export { listNamedDocuments } from "#instructions/form/utils/listNamedDocuments.ts";
export { listOverruns } from "#instructions/form/utils/listOverruns.ts";
export { listUnknownArguments } from "#instructions/form/utils/listUnknownArguments.ts";
export { parseDocument } from "#instructions/form/utils/parseDocument.ts";
export { readFact } from "#instructions/form/utils/readFact.ts";
export { readMetalbrainFact } from "#instructions/form/utils/readMetalbrainFact.ts";
export { readStatedFact } from "#instructions/form/utils/readStatedFact.ts";
export { resolveDocument } from "#instructions/form/utils/resolveDocument.ts";
// @end
