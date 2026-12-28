import { includes } from "@auaust/toolkit/array";

import { listGeneratedRules } from "#metalbrain/commands/operations/listGeneratedRules.ts";
import { loadInstructionInputs } from "#metalbrain/commands/operations/loadInstructionInputs.ts";
import {
  fillReferenceBlocks,
  hasPreferredAgents,
  updateInstructionFiles,
  writeGeneratedRules,
} from "#metalbrain/runtimes";
import type { ProjectSource } from "#metalbrain/commands/ports";
import type {
  AgentFilePart,
  InstructionInputs,
} from "#metalbrain/commands/types";

async function writeRules(
  source: ProjectSource,
  inputs: InstructionInputs,
): Promise<void> {
  const { root, filesystem } = source;

  const generators = await source.loadRuleGenerators();

  await writeGeneratedRules({
    filesystem,
    renderer: inputs.renderer,
    generators: generators.map(({ generator, contributor = "the project" }) => {
      return {
        name: generator.name,
        owner: contributor,
        generate(rulesDirectory) {
          return generator.load({ root, rulesDirectory });
        },
      };
    }),
    async installed() {
      const rules = await listGeneratedRules(source);

      return [...rules.keys()];
    },
  });
}

/**
 * Stages the `parts` that are instruction files in `source`'s project: its
 * generated rules, its installed skills, agents and rules, then their `@reference`
 * blocks. Stages nothing without a preferred agent.
 */
export async function writeInstructionFiles(
  source: ProjectSource,
  parts: readonly AgentFilePart[],
): Promise<void> {
  const agents = await source.loadAgents();

  if (!hasPreferredAgents(agents)) {
    return;
  }

  const inputs = await loadInstructionInputs(source);

  if (includes(parts, "generated-rules")) {
    await writeRules(source, inputs);
  }

  if (includes(parts, "instructions")) {
    await updateInstructionFiles(inputs);
  }

  if (includes(parts, "references")) {
    await fillReferenceBlocks({
      ...inputs,
      directives: agents.foreignDirectives,
      warn(message) {
        source.reporter.warn(message);
      },
    });
  }
}
