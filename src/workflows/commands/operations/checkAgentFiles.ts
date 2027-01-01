import { filter } from "@auaust/toolkit/array";

import {
  findCitationViolations,
  findMissingFragmentFiles,
  findReadingViolations,
  findTableCellViolations,
  settleWordCaps,
} from "#instructions";
import { tableCellWords, wordCapsFileName } from "#instructions/constants";
import { metalbrainStateDirectory } from "#project/workspace/constants";
import { hasPreferredAgents } from "#runtimes";
import { recordKinds } from "#tools/records/kinds/constants";
import {
  findNamespaceViolations,
  findRecordViolations,
  throwViolations,
} from "#tools/records/store";
import { createCitationPolicy } from "#workflows/commands/adapters/createCitationPolicy.ts";
import {
  addRuleCommand,
  agentFileChecks,
  agentFileReports,
} from "#workflows/commands/constants";
import { isProjectFile } from "#workflows/commands/operations/isProjectFile.ts";
import { listGeneratedRules } from "#workflows/commands/operations/listGeneratedRules.ts";
import { loadInstructionInputs } from "#workflows/commands/operations/loadInstructionInputs.ts";
import { loadLoadPlans } from "#workflows/commands/operations/loadLoadPlans.ts";
import { locateInstruction } from "#workflows/commands/operations/locateInstruction.ts";
import { reportAgentFiles } from "#workflows/commands/operations/reportAgentFiles.ts";
import { resolveRecordWriteOptions } from "#workflows/commands/operations/resolveRecordWriteOptions.ts";
import type { ProjectSource } from "#workflows/commands/ports";
import type {
  AgentFileCheck,
  AgentFileFailure,
  AgentFileReport,
  InstructionInputs,
} from "#workflows/commands/types";

type CheckRun = (source: ProjectSource) => Promise<void>;

/**
 * The run of a check reading the project's instructions, loaded as it starts.
 */
function readingInstructions(
  check: (source: ProjectSource, inputs: InstructionInputs) => Promise<void>,
): CheckRun {
  return async function run(source) {
    await check(source, await loadInstructionInputs(source));
  };
}

const runs: Readonly<Record<AgentFileCheck, CheckRun>> = {
  async "records"(source) {
    const violations = findNamespaceViolations(recordKinds);

    for (const kind of recordKinds) {
      violations.push(
        ...(await findRecordViolations(
          source.filesystem,
          kind,
          await resolveRecordWriteOptions(source, kind),
        )),
      );
    }

    throwViolations(
      "Agent records depart from their file schemas:",
      violations,
    );
  },
  "table-cells": readingInstructions(async ({ filesystem }, { agents }) => {
    throwViolations(
      `Instruction table cells exceed ${tableCellWords} words:`,
      await findTableCellViolations({
        filesystem,
        instructionFiles: agents.instructionFiles,
      }),
    );
  }),
  "fragment-files": readingInstructions(async (source, inputs) => {
    throwViolations(
      "Instruction fragments reference project files that do not exist; create each file or remove its fragment:",
      await findMissingFragmentFiles({
        ...inputs,
        instructionFiles: inputs.agents.instructionFiles,
        addRuleCommand,
        citations: createCitationPolicy(source),
      }),
    );
  }),
  "citations": readingInstructions(async (source, { agents, runtimes }) => {
    const generated = await listGeneratedRules(source);

    throwViolations(
      "Agent instructions cite targets that do not exist; name the target, or put text citing none in a code span:",
      await findCitationViolations({
        filesystem: source.filesystem,
        instructionFiles: agents.instructionFiles,
        runtimes: filter(runtimes, ({ name }) => {
          return agents.preferred?.some((agent) => agent === name) === true;
        }),
        generated: new Set(generated.keys()),
        async locate(reference, file) {
          return locateInstruction(source, reference, file);
        },
      }),
    );
  }),
  "readings": readingInstructions(
    async ({ root }, { fragments, instructions, runtimes }) => {
      throwViolations(
        "Instruction entries misstate what their readers read; value each document and rule in the entry's readings, each reader of a rule in its readers:",
        await findReadingViolations({
          instructions,
          fragments,
          skillDirectories: runtimes.flatMap(({ skills }) => {
            return skills ?? [];
          }),
          async isOwned(file) {
            return isProjectFile(root, file);
          },
        }),
      );
    },
  ),
  "word-caps": readingInstructions(
    async (source, { workspace, instructions }) => {
      const plans = await loadLoadPlans(source);

      if (plans.size === 0) {
        return;
      }

      throwViolations(
        `Roles and rules over their word caps in ${metalbrainStateDirectory}/${wordCapsFileName}:`,
        await settleWordCaps(workspace, [...plans.values()], instructions),
      );
    },
  ),
};

/**
 * Checks the agent files of `source`'s project as staged, then reports what needs
 * no failure: the step of a sync a host calls once they are written. Stages only
 * lowered word caps, and answers each check that failed, having run them all.
 */
export async function checkAgentFiles(
  source: ProjectSource,
  {
    checks = agentFileChecks,
    reports = agentFileReports,
  }: {
    /**
     * The checks to run, all by default.
     */
    checks?: readonly AgentFileCheck[];
    /**
     * What to report, all by default.
     */
    reports?: readonly AgentFileReport[];
  } = {},
): Promise<readonly AgentFileFailure[]> {
  const agents = await source.loadAgents();

  const failures: AgentFileFailure[] = [];

  for (const check of hasPreferredAgents(agents) ? checks : []) {
    try {
      await runs[check](source);
    } catch (error) {
      failures.push({ check, error });
    }
  }

  await reportAgentFiles(source, reports);

  return failures;
}
