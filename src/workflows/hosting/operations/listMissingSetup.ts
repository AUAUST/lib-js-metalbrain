import { hasPreferredAgents } from "#runtimes";
import { listSetupParts } from "#workflows/hosting/operations/listSetupParts.ts";
import { openedProjects } from "#workflows/hosting/services/openedProjects.ts";
import type { HostedProject, MissingSetup } from "#workflows/hosting/types";

/**
 * The parts of its setup `project` lacks and can install now, in the order to
 * install them; none without a preferred agent. A part is listed once what it
 * needs exists: list again after each installation.
 */
export async function listMissingSetup(
  project: HostedProject,
): Promise<readonly MissingSetup[]> {
  const source = openedProjects.read(project);

  if (!hasPreferredAgents(await source.loadAgents())) {
    return [];
  }

  const missing: MissingSetup[] = [];

  for (const { name, findMissing } of listSetupParts(source)) {
    const found = await findMissing();

    if (found !== undefined) {
      missing.push({ part: name, ...found });
    }
  }

  return missing;
}
