import { defineEslintConfig } from "@auaust/engrenage/eslint";

export default defineEslintConfig.at(import.meta.url)(
  {},
  {
    files: [
      "src/foundation/blocks/utils/syncBlocks.ts",
      "src/foundation/json/utils/writeJsonValue.ts",
      "src/foundation/shell/utils/readLiteral.ts",
      "src/metalbrain/claude/operations/readClaudeTranscript.ts",
      "src/metalbrain/instructions/operations/createLoadPlan.ts",
      "src/metalbrain/instructions/operations/findBrokenCitations.ts",
      "src/metalbrain/planning/issues/contract/utils/checkIssueBody.ts",
      "src/metalbrain/planning/issues/contract/utils/checkIssueReadiness.ts",
      "src/metalbrain/planning/issues/drafts/operations/resolvePublishedAncestors.ts",
      "src/metalbrain/records/matching/utils/parseQuery.ts",
      "src/metalbrain/records/operations/relocateRecordSites.ts",
      "src/metalbrain/runtimes/operations/checkAgents.ts",
      "src/metalbrain/runtimes/operations/getInstructionTemplates.ts",
      "src/metalbrain/runtimes/operations/placeSkillFiles.ts",
      "src/metalbrain/runtimes/operations/updateInstructionFiles.ts",
      "src/nexus/extensions/utils/collectExtensions.ts",
      "src/nexus/extensions/utils/loadPackageContributions.ts",
      "src/nexus/extensions/utils/orderListSlot.ts",
    ],
    rules: {
      "engrenage/cognitive-complexity": "off", // @debt functions copied from engrenage, which turns the rule off everywhere; refactor them, then drop their files here
    },
  },
  {
    files: [
      "bin/metalbrain/agents/index.ts",
      "bin/metalbrain/backlog/index.ts",
      "bin/metalbrain/logs/index.ts",
      "bin/metalbrain/planning/issue/index.ts",
      "src/foundation/filesystem/factories/createFilesystem.ts",
      "src/foundation/options/utils/createResolver.ts",
      "src/foundation/shell/operations/parseShell.ts",
      "src/metalbrain/claude/operations/readClaudeTranscript.ts",
      "src/metalbrain/commands/adapters/createConfigSource.ts",
      "src/metalbrain/instructions/operations/createInstructionRegistry.ts",
      "src/metalbrain/instructions/operations/createLoadPlan.ts",
      "src/metalbrain/instructions/operations/findBrokenCitations.ts",
      "src/metalbrain/instructions/operations/findReadingViolations.ts",
      "src/metalbrain/planning/issues/contract/operations/checkIssueTree.ts",
      "src/metalbrain/planning/issues/contract/utils/checkIssueReadiness.ts",
      "src/metalbrain/planning/issues/drafts/utils/checkDrafts.ts",
      "src/metalbrain/planning/issues/reads/factories/createIssueCache.ts",
      "src/metalbrain/runtimes/operations/checkAgents.ts",
      "src/metalbrain/runtimes/utils/formatAgentRuns.ts",
      "src/nexus/extensions/utils/collectExtensions.ts",
      "src/nexus/extensions/utils/createRegistry.ts",
    ],
    rules: {
      "engrenage/max-lines-per-function": "off", // @debt functions copied from engrenage, which turns the rule off everywhere; refactor them, then drop their files here
    },
  },
);
