import { defineEslintConfig } from "@auaust/engrenage/eslint";

export default defineEslintConfig.at(import.meta.url)(
  {},
  {
    files: [
      "src/foundation/blocks/utils/syncBlocks.ts",
      "src/foundation/json/utils/writeJsonValue.ts",
      "src/foundation/shell/utils/readLiteral.ts",
      "src/harnesses/claude/operations/readClaudeTranscript.ts",
      "src/instructions/operations/createLoadPlan.ts",
      "src/instructions/operations/findBrokenCitations.ts",
      "src/tools/planning/contract/utils/checkIssueBody.ts",
      "src/tools/planning/contract/utils/checkIssueReadiness.ts",
      "src/tools/planning/drafts/operations/resolvePublishedAncestors.ts",
      "src/tools/records/store/matching/utils/parseQuery.ts",
      "src/tools/records/store/operations/relocateRecordSites.ts",
      "src/runtimes/operations/checkAgents.ts",
      "src/runtimes/operations/getInstructionTemplates.ts",
      "src/runtimes/operations/placeSkillFiles.ts",
      "src/runtimes/operations/updateInstructionFiles.ts",
    ],
    rules: {
      "engrenage/cognitive-complexity": "off", // @debt functions copied from engrenage, which turns the rule off everywhere; refactor them, then drop their files here
    },
  },
  {
    files: [
      "bin/metalbrain/agents/index.ts",
      "bin/metalbrain/logs/index.ts",
      "bin/metalbrain/planning/issue/index.ts",
      "src/project/changes/factories/createStagingFilesystem.ts",
      "src/foundation/shell/operations/parseShell.ts",
      "src/harnesses/claude/operations/readClaudeTranscript.ts",
      "src/workflows/commands/adapters/createConfigSource.ts",
      "src/instructions/operations/createInstructionRegistry.ts",
      "src/instructions/operations/createLoadPlan.ts",
      "src/instructions/operations/findBrokenCitations.ts",
      "src/instructions/operations/findReadingViolations.ts",
      "src/tools/planning/contract/operations/checkIssueTree.ts",
      "src/tools/planning/contract/utils/checkIssueReadiness.ts",
      "src/tools/planning/drafts/utils/checkDrafts.ts",
      "src/tools/planning/reads/factories/createIssueCache.ts",
      "src/runtimes/operations/checkAgents.ts",
      "src/runtimes/utils/formatAgentRuns.ts",
    ],
    rules: {
      "engrenage/max-lines-per-function": "off", // @debt functions copied from engrenage, which turns the rule off everywhere; refactor them, then drop their files here
    },
  },
  {
    files: ["src/tools/records/**", "src/tools/scratch/**"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: String.raw`:matches(ImportDeclaration, ImportExpression, ExportNamedDeclaration, ExportAllDeclaration)[source.value=/^#tools\u002Fgithub(\u002F|$)/]`,
          message: "Only planning may depend on the `github` tool.",
        },
      ],
    },
  },
);
