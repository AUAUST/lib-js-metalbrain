import { addRuleCommand } from "#metalbrain/commands/constants";
import { checkProjectAgents } from "#metalbrain/commands/operations/checkProjectAgents.ts";
import { listUnresolvedFindings } from "#metalbrain/commands/operations/listUnresolvedFindings.ts";
import { loadInstructionInputs } from "#metalbrain/commands/operations/loadInstructionInputs.ts";
import { getMissingDefaultRules } from "#metalbrain/instructions";
import {
  formatAgentCheck,
  hasPreferredAgents,
  type AgentCheckFinding,
} from "#metalbrain/runtimes";
import type { ProjectSource } from "#metalbrain/commands/ports";
import type { AgentFileReport } from "#metalbrain/commands/types";

const levels = {
  "conflicting": "warn",
  "disabled": "warn",
  "unsupported": "warn",
  "configured": "info",
  "runtime-unverified": "info",
} as const satisfies Record<AgentCheckFinding["status"], "warn" | "info">;

async function reportFindings(source: ProjectSource): Promise<void> {
  const { reporter } = source;

  const stated = await source.loadFindings();

  const unresolved = await listUnresolvedFindings(source);

  for (const { severity, message } of [...stated, ...unresolved]) {
    reporter[severity === "notice" ? "info" : "warn"](message);
  }
}

async function reportIntegration(source: ProjectSource): Promise<void> {
  const { reporter } = source;

  for (const finding of await checkProjectAgents(source)) {
    reporter[levels[finding.status]](formatAgentCheck(finding));
  }
}

async function reportMissingRules(source: ProjectSource): Promise<void> {
  const missing = await getMissingDefaultRules(
    await loadInstructionInputs(source),
  );

  if (missing.length === 0) {
    return;
  }

  const names = missing.map(({ name }) => name).join(", ");

  source.reporter.info(
    `Active extensions ship default agent rules this project lacks: ${names}. Consider reviewing them and installing each with ${addRuleCommand} <name>.`,
  );
}

async function reportMissingCompass(source: ProjectSource): Promise<void> {
  const { compass } = await source.loadAgents();

  if (compass !== undefined) {
    return;
  }

  source.reporter.info(
    `The project declares no Compass for its agents: set ${source.describeOption("compass")} to a paragraph stating what the project does, drafted with its maintainers.`,
  );
}

const reporters: Readonly<
  Record<AgentFileReport, (source: ProjectSource) => Promise<void>>
> = {
  "findings": reportFindings,
  "integration": reportIntegration,
  "missing-rules": reportMissingRules,
  "missing-compass": reportMissingCompass,
};

/**
 * Reports each of `reports` through `source`'s reporter, only its findings
 * without a preferred agent, warning only on what needs action.
 */
export async function reportAgentFiles(
  source: ProjectSource,
  reports: readonly AgentFileReport[],
): Promise<void> {
  const agents = await source.loadAgents();

  const applied = hasPreferredAgents(agents)
    ? reports
    : reports.filter((report) => report === "findings");

  for (const report of applied) {
    await reporters[report](source);
  }
}
