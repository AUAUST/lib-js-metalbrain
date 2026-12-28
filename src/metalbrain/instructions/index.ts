export {
  defineDocument,
  defineFact,
  defineInstruction,
} from "#metalbrain/instructions/form";
export {
  contributionSlots,
  instructionSlot,
  instructionVersion,
  ruleVersion,
} from "#metalbrain/instructions/slots/constants";
export type {
  DocumentCondition,
  DocumentDefinition,
  DocumentPart,
  DocumentReference,
  ExtensionReference,
  FactDefinition,
  FactPart,
  InstructionDefinition,
  InstructionDocument,
  ListJoin,
} from "#metalbrain/instructions/form";

// @barrel operations
export { addAgentRules } from "#metalbrain/instructions/operations/addAgentRules.ts";
export { collectContributors } from "#metalbrain/instructions/operations/collectContributors.ts";
export { createDefinitionHost } from "#metalbrain/instructions/operations/createDefinitionHost.ts";
export { createDocumentHost } from "#metalbrain/instructions/operations/createDocumentHost.ts";
export { createInstructionRegistry } from "#metalbrain/instructions/operations/createInstructionRegistry.ts";
export { createLoadPlan } from "#metalbrain/instructions/operations/createLoadPlan.ts";
export { createProjectContributor } from "#metalbrain/instructions/operations/createProjectContributor.ts";
export { findBrokenCitations } from "#metalbrain/instructions/operations/findBrokenCitations.ts";
export { findCitationViolations } from "#metalbrain/instructions/operations/findCitationViolations.ts";
export { findContributorViolations } from "#metalbrain/instructions/operations/findContributorViolations.ts";
export { findMissingFragmentFiles } from "#metalbrain/instructions/operations/findMissingFragmentFiles.ts";
export { findReadingViolations } from "#metalbrain/instructions/operations/findReadingViolations.ts";
export { findTableCellViolations } from "#metalbrain/instructions/operations/findTableCellViolations.ts";
export { findTextFile } from "#metalbrain/instructions/operations/findTextFile.ts";
export { getMissingDefaultRules } from "#metalbrain/instructions/operations/getMissingDefaultRules.ts";
export { getMissingRuleTemplates } from "#metalbrain/instructions/operations/getMissingRuleTemplates.ts";
export { getRegisteredTemplates } from "#metalbrain/instructions/operations/getRegisteredTemplates.ts";
export { getRuleReferences } from "#metalbrain/instructions/operations/getRuleReferences.ts";
export { getRuleTemplates } from "#metalbrain/instructions/operations/getRuleTemplates.ts";
export { getSharedFiles } from "#metalbrain/instructions/operations/getSharedFiles.ts";
export { getTextFile } from "#metalbrain/instructions/operations/getTextFile.ts";
export { installAgentsFile } from "#metalbrain/instructions/operations/installAgentsFile.ts";
export { listContributedInstructions } from "#metalbrain/instructions/operations/listContributedInstructions.ts";
export { listDeclaredFacts } from "#metalbrain/instructions/operations/listDeclaredFacts.ts";
export { listInstalledReferences } from "#metalbrain/instructions/operations/listInstalledReferences.ts";
export { listPublishedDocuments } from "#metalbrain/instructions/operations/listPublishedDocuments.ts";
export { listReferenceFiles } from "#metalbrain/instructions/operations/listReferenceFiles.ts";
export { listStaleSkillFiles } from "#metalbrain/instructions/operations/listStaleSkillFiles.ts";
export { listTextFiles } from "#metalbrain/instructions/operations/listTextFiles.ts";
export { locateInstruction } from "#metalbrain/instructions/operations/locateInstruction.ts";
export { parseInstruction } from "#metalbrain/instructions/operations/parseInstruction.ts";
export { readDefinedText } from "#metalbrain/instructions/operations/readDefinedText.ts";
export { readMarkdownText } from "#metalbrain/instructions/operations/readMarkdownText.ts";
export { refuseFileClashes } from "#metalbrain/instructions/operations/refuseFileClashes.ts";
export { refuseProjectMistakes } from "#metalbrain/instructions/operations/refuseProjectMistakes.ts";
export { removeFileBlocks } from "#metalbrain/instructions/operations/removeFileBlocks.ts";
export { removeReferenceBlock } from "#metalbrain/instructions/operations/removeReferenceBlock.ts";
export { renameReferences } from "#metalbrain/instructions/operations/renameReferences.ts";
export { renderDefinedText } from "#metalbrain/instructions/operations/renderDefinedText.ts";
export { resolveAgentReference } from "#metalbrain/instructions/operations/resolveAgentReference.ts";
export { resolveFacts } from "#metalbrain/instructions/operations/resolveFacts.ts";
export { resolveSnippet } from "#metalbrain/instructions/operations/resolveSnippet.ts";
export { settleWordCaps } from "#metalbrain/instructions/operations/settleWordCaps.ts";
export { syncFrontmatter } from "#metalbrain/instructions/operations/syncFrontmatter.ts";
// @end

// @barrel ports
export type * from "#metalbrain/instructions/ports";
// @end

// @barrel types
export type * from "#metalbrain/instructions/types";
// @end

// @barrel utils
export { countLoadWords } from "#metalbrain/instructions/utils/countLoadWords.ts";
export { createDefinedEntry } from "#metalbrain/instructions/utils/createDefinedEntry.ts";
export { createInstructionFile } from "#metalbrain/instructions/utils/createInstructionFile.ts";
export { createPathResolver } from "#metalbrain/instructions/utils/createPathResolver.ts";
export { createSkillFileFiller } from "#metalbrain/instructions/utils/createSkillFileFiller.ts";
export { createWordCapsFiller } from "#metalbrain/instructions/utils/createWordCapsFiller.ts";
export { fillOwners } from "#metalbrain/instructions/utils/fillOwners.ts";
export { filterConditionalBlocks } from "#metalbrain/instructions/utils/filterConditionalBlocks.ts";
export { findPublishedDocument } from "#metalbrain/instructions/utils/findPublishedDocument.ts";
export { formatLoads } from "#metalbrain/instructions/utils/formatLoads.ts";
export { formatReferenceMarker } from "#metalbrain/instructions/utils/formatReferenceMarker.ts";
export { formatTextReference } from "#metalbrain/instructions/utils/formatTextReference.ts";
export { getInstructionPath } from "#metalbrain/instructions/utils/getInstructionPath.ts";
export { getPackageName } from "#metalbrain/instructions/utils/getPackageName.ts";
export { getTextsSubpath } from "#metalbrain/instructions/utils/getTextsSubpath.ts";
export { isInstruction } from "#metalbrain/instructions/utils/isInstruction.ts";
export { isOrphanedReference } from "#metalbrain/instructions/utils/isOrphanedReference.ts";
export { isSkillFileReference } from "#metalbrain/instructions/utils/isSkillFileReference.ts";
export { isSupportingReference } from "#metalbrain/instructions/utils/isSupportingReference.ts";
export { isUnreadReference } from "#metalbrain/instructions/utils/isUnreadReference.ts";
export { isWithdrawnReference } from "#metalbrain/instructions/utils/isWithdrawnReference.ts";
export { leaveOutUnresolvedInstructions } from "#metalbrain/instructions/utils/leaveOutUnresolvedInstructions.ts";
export { listContributingPackages } from "#metalbrain/instructions/utils/listContributingPackages.ts";
export { listEntryNames } from "#metalbrain/instructions/utils/listEntryNames.ts";
export { listGeneratorNames } from "#metalbrain/instructions/utils/listGeneratorNames.ts";
export { listInstructionHints } from "#metalbrain/instructions/utils/listInstructionHints.ts";
export { listInstructionMarkers } from "#metalbrain/instructions/utils/listInstructionMarkers.ts";
export { listKnownDocuments } from "#metalbrain/instructions/utils/listKnownDocuments.ts";
export { listMentionedFiles } from "#metalbrain/instructions/utils/listMentionedFiles.ts";
export { listReaderPaths } from "#metalbrain/instructions/utils/listReaderPaths.ts";
export { listReferenceBlocks } from "#metalbrain/instructions/utils/listReferenceBlocks.ts";
export { listReferences } from "#metalbrain/instructions/utils/listReferences.ts";
export { listRuleGlobs } from "#metalbrain/instructions/utils/listRuleGlobs.ts";
export { listTextSections } from "#metalbrain/instructions/utils/listTextSections.ts";
export { listUnknownNames } from "#metalbrain/instructions/utils/listUnknownNames.ts";
export { listUnreadPaths } from "#metalbrain/instructions/utils/listUnreadPaths.ts";
export { maskUncitingText } from "#metalbrain/instructions/utils/maskUncitingText.ts";
export { readInstructionPath } from "#metalbrain/instructions/utils/readInstructionPath.ts";
export { readPackageName } from "#metalbrain/instructions/utils/readPackageName.ts";
export { readsBesideSkill } from "#metalbrain/instructions/utils/readsBesideSkill.ts";
export { renderFragment } from "#metalbrain/instructions/utils/renderFragment.ts";
export { splitInstructionTexts } from "#metalbrain/instructions/utils/splitInstructionTexts.ts";
// @end
