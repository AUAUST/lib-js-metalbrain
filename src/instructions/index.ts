export {
  consultDocument,
  defineDocument,
  defineFact,
  defineInstruction,
  placeDocument,
  whenPlanning,
} from "#instructions/form";
export {
  contributionSlots,
  helpManifestKey,
  helpStatement,
  instructionSlot,
  instructionVersion,
  logSlot,
  ruleVersion,
  siteSlot,
  siteVersion,
  statedLogSchema,
} from "#instructions/slots/constants";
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
} from "#instructions/form";

// @barrel operations
export { addAgentRules } from "#instructions/operations/addAgentRules.ts";
export { collectContributors } from "#instructions/operations/collectContributors.ts";
export { createDefinitionHost } from "#instructions/operations/createDefinitionHost.ts";
export { createDocumentHost } from "#instructions/operations/createDocumentHost.ts";
export { createInstructionRegistry } from "#instructions/operations/createInstructionRegistry.ts";
export { createLoadPlan } from "#instructions/operations/createLoadPlan.ts";
export { createProjectContributor } from "#instructions/operations/createProjectContributor.ts";
export { findBrokenCitations } from "#instructions/operations/findBrokenCitations.ts";
export { findCitationViolations } from "#instructions/operations/findCitationViolations.ts";
export { findContributorViolations } from "#instructions/operations/findContributorViolations.ts";
export { findMissingFragmentFiles } from "#instructions/operations/findMissingFragmentFiles.ts";
export { findReaderViolations } from "#instructions/operations/findReaderViolations.ts";
export { findReferencedText } from "#instructions/operations/findReferencedText.ts";
export { findTableCellViolations } from "#instructions/operations/findTableCellViolations.ts";
export { findTextFile } from "#instructions/operations/findTextFile.ts";
export { getMissingDefaultRules } from "#instructions/operations/getMissingDefaultRules.ts";
export { getMissingRuleTemplates } from "#instructions/operations/getMissingRuleTemplates.ts";
export { getRegisteredTemplates } from "#instructions/operations/getRegisteredTemplates.ts";
export { getRuleReferences } from "#instructions/operations/getRuleReferences.ts";
export { getRuleTemplates } from "#instructions/operations/getRuleTemplates.ts";
export { getSharedFiles } from "#instructions/operations/getSharedFiles.ts";
export { getTextFile } from "#instructions/operations/getTextFile.ts";
export { installAgentsFile } from "#instructions/operations/installAgentsFile.ts";
export { listContributedInstructions } from "#instructions/operations/listContributedInstructions.ts";
export { listDeclaredFacts } from "#instructions/operations/listDeclaredFacts.ts";
export { listInstalledReferences } from "#instructions/operations/listInstalledReferences.ts";
export { listPublishedDocuments } from "#instructions/operations/listPublishedDocuments.ts";
export { listReferenceFiles } from "#instructions/operations/listReferenceFiles.ts";
export { listStaleSkillFiles } from "#instructions/operations/listStaleSkillFiles.ts";
export { listTextFiles } from "#instructions/operations/listTextFiles.ts";
export { locateInstruction } from "#instructions/operations/locateInstruction.ts";
export { parseInstruction } from "#instructions/operations/parseInstruction.ts";
export { readDefinedText } from "#instructions/operations/readDefinedText.ts";
export { refuseFileClashes } from "#instructions/operations/refuseFileClashes.ts";
export { refuseProjectMistakes } from "#instructions/operations/refuseProjectMistakes.ts";
export { removeFileBlocks } from "#instructions/operations/removeFileBlocks.ts";
export { removeReferenceBlock } from "#instructions/operations/removeReferenceBlock.ts";
export { renameReferences } from "#instructions/operations/renameReferences.ts";
export { renderDefinedText } from "#instructions/operations/renderDefinedText.ts";
export { resolveAgentReference } from "#instructions/operations/resolveAgentReference.ts";
export { resolveFacts } from "#instructions/operations/resolveFacts.ts";
export { resolveSnippet } from "#instructions/operations/resolveSnippet.ts";
export { settleWordCaps } from "#instructions/operations/settleWordCaps.ts";
export { syncFrontmatter } from "#instructions/operations/syncFrontmatter.ts";
// @end

// @barrel ports
export type * from "#instructions/ports";
// @end

// @barrel types
export type * from "#instructions/types";
// @end

// @barrel utils
export { countLoadWords } from "#instructions/utils/countLoadWords.ts";
export { createDefinedEntry } from "#instructions/utils/createDefinedEntry.ts";
export { createInstructionFile } from "#instructions/utils/createInstructionFile.ts";
export { createPathResolver } from "#instructions/utils/createPathResolver.ts";
export { createSkillFileFiller } from "#instructions/utils/createSkillFileFiller.ts";
export { createWordCapsFiller } from "#instructions/utils/createWordCapsFiller.ts";
export { fillOwners } from "#instructions/utils/fillOwners.ts";
export { filterConditionalBlocks } from "#instructions/utils/filterConditionalBlocks.ts";
export { findPublishedDocument } from "#instructions/utils/findPublishedDocument.ts";
export { formatLoads } from "#instructions/utils/formatLoads.ts";
export { formatReferenceMarker } from "#instructions/utils/formatReferenceMarker.ts";
export { formatTextReference } from "#instructions/utils/formatTextReference.ts";
export { getInstructionPath } from "#instructions/utils/getInstructionPath.ts";
export { getPackageName } from "#instructions/utils/getPackageName.ts";
export { getTextsSubpath } from "#instructions/utils/getTextsSubpath.ts";
export { isInstruction } from "#instructions/utils/isInstruction.ts";
export { isOrphanedReference } from "#instructions/utils/isOrphanedReference.ts";
export { isSkillFileReference } from "#instructions/utils/isSkillFileReference.ts";
export { isSupportingReference } from "#instructions/utils/isSupportingReference.ts";
export { isUnreadReference } from "#instructions/utils/isUnreadReference.ts";
export { isWithdrawnReference } from "#instructions/utils/isWithdrawnReference.ts";
export { leaveOutUnresolvedInstructions } from "#instructions/utils/leaveOutUnresolvedInstructions.ts";
export { listContributingPackages } from "#instructions/utils/listContributingPackages.ts";
export { listDistinctOrigins } from "#instructions/utils/listDistinctOrigins.ts";
export { listEntryNames } from "#instructions/utils/listEntryNames.ts";
export { listGeneratorNames } from "#instructions/utils/listGeneratorNames.ts";
export { listInstructionHints } from "#instructions/utils/listInstructionHints.ts";
export { listInstructionMarkers } from "#instructions/utils/listInstructionMarkers.ts";
export { listKnownDocuments } from "#instructions/utils/listKnownDocuments.ts";
export { listMentionedFiles } from "#instructions/utils/listMentionedFiles.ts";
export { listReaderPaths } from "#instructions/utils/listReaderPaths.ts";
export { listReferenceBlocks } from "#instructions/utils/listReferenceBlocks.ts";
export { listReferences } from "#instructions/utils/listReferences.ts";
export { listRegistryDocuments } from "#instructions/utils/listRegistryDocuments.ts";
export { listRuleGlobs } from "#instructions/utils/listRuleGlobs.ts";
export { listTextOrigins } from "#instructions/utils/listTextOrigins.ts";
export { listTextSections } from "#instructions/utils/listTextSections.ts";
export { listUnknownNames } from "#instructions/utils/listUnknownNames.ts";
export { listUnreadPaths } from "#instructions/utils/listUnreadPaths.ts";
export { maskUncitingText } from "#instructions/utils/maskUncitingText.ts";
export { readInstructionPath } from "#instructions/utils/readInstructionPath.ts";
export { readPackageName } from "#instructions/utils/readPackageName.ts";
export { readsBesideSkill } from "#instructions/utils/readsBesideSkill.ts";
export { renderFragment } from "#instructions/utils/renderFragment.ts";
export { splitInstructionTexts } from "#instructions/utils/splitInstructionTexts.ts";
// @end
