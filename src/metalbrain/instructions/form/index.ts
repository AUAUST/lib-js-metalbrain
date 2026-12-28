// @debt this child re-exports its parent's contribution types only to publish them: the parent as entry would also publish its `constants.ts`, which an internal domain could hold instead
export type {
  AgentEntry,
  AgentRuleGenerator,
  DirectoryDescription,
  GeneratedRule,
  InstructionEntry,
  RuleEntry,
  SectionEntry,
  SkillEntry,
} from "#metalbrain/instructions/ports";
export type { InstructionContribution } from "#metalbrain/instructions/types";

// @barrel operations
export { findDefinitionViolations } from "#metalbrain/instructions/form/operations/findDefinitionViolations.ts";
export { renderDocument } from "#metalbrain/instructions/form/operations/renderDocument.ts";
// @end

// @barrel ports
export type * from "#metalbrain/instructions/form/ports";
// @end

// @barrel types
export type * from "#metalbrain/instructions/form/types";
// @end

// @barrel utils
export { collectReadings } from "#metalbrain/instructions/form/utils/collectReadings.ts";
export { defineDocument } from "#metalbrain/instructions/form/utils/defineDocument.ts";
export { defineFact } from "#metalbrain/instructions/form/utils/defineFact.ts";
export { defineInstruction } from "#metalbrain/instructions/form/utils/defineInstruction.ts";
export { findFact } from "#metalbrain/instructions/form/utils/findFact.ts";
export { findMetalbrainFact } from "#metalbrain/instructions/form/utils/findMetalbrainFact.ts";
export { isDocumentReference } from "#metalbrain/instructions/form/utils/isDocumentReference.ts";
export { joinItems } from "#metalbrain/instructions/form/utils/joinItems.ts";
export { joinPieces } from "#metalbrain/instructions/form/utils/joinPieces.ts";
export { listDefinedTexts } from "#metalbrain/instructions/form/utils/listDefinedTexts.ts";
export { listNamedDocuments } from "#metalbrain/instructions/form/utils/listNamedDocuments.ts";
export { listUnknownArguments } from "#metalbrain/instructions/form/utils/listUnknownArguments.ts";
export { parseDocument } from "#metalbrain/instructions/form/utils/parseDocument.ts";
export { readFact } from "#metalbrain/instructions/form/utils/readFact.ts";
export { readMetalbrainFact } from "#metalbrain/instructions/form/utils/readMetalbrainFact.ts";
export { readStatedFact } from "#metalbrain/instructions/form/utils/readStatedFact.ts";
export { resolveDocument } from "#metalbrain/instructions/form/utils/resolveDocument.ts";
// @end
