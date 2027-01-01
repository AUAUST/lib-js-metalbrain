import { findDefinitionViolations, listOverruns } from "#instructions/form";
import { createDefinitionHost } from "#instructions/operations/createDefinitionHost.ts";
import { isInstruction } from "#instructions/utils/isInstruction.ts";
import type { collectContributors } from "#instructions/operations/collectContributors.ts";

/**
 * What is wrong with the instructions and documents the package `name` of
 * `registry` contributes in code, metalbrain's texts shipped at `ownRoot`.
 */
export async function findContributorViolations(
  registry: Awaited<ReturnType<typeof collectContributors>>,
  { name, ownRoot }: { readonly name: string; readonly ownRoot: URL },
): Promise<readonly string[]> {
  const host = createDefinitionHost(registry, ownRoot);

  const unread = registry.findings.filter(({ source, severity }) => {
    return (
      severity === "refusal" || (severity === "warning" && source === name)
    );
  });

  const violations = unread.map(({ message }) => message);

  for (const { entry, extension } of registry.registered(
    "agents.instructions",
  )) {
    if (extension.name !== name || entry.kind === "fact" || "former" in entry) {
      continue;
    }

    if (isInstruction(entry)) {
      violations.push(...listOverruns(entry));
    }

    violations.push(...(await findDefinitionViolations(entry, name, host)));
  }

  return [...new Set(violations)];
}
