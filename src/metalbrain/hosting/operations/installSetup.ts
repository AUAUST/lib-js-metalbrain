import { listMissingSetup } from "#metalbrain/hosting/operations/listMissingSetup.ts";
import { listSetupParts } from "#metalbrain/hosting/operations/listSetupParts.ts";
import { openedProjects } from "#metalbrain/hosting/services/openedProjects.ts";
import { requireKnownNames } from "#metalbrain/hosting/utils/requireKnownNames.ts";
import type { HostedProject } from "#metalbrain/hosting/types";

/**
 * Stages one part of the setup of `project`, as `listMissingSetup` lists it,
 * neither formatting nor settling it. A sync then fills the `@reference`
 * blocks it writes.
 *
 * @throws {Error} The part is unknown or not listed as missing, or a choice is
 * not among those it offers.
 */
export async function installSetup(
  project: HostedProject,
  {
    part: name,
    choices,
  }: {
    /**
     * The part to install.
     */
    readonly part: string;
    /**
     * The names to install among the part's choices; its default ones
     * when left out.
     */
    readonly choices?: readonly string[] | undefined;
  },
): Promise<void> {
  const parts = listSetupParts(openedProjects.read(project));

  requireKnownNames(
    "setup part",
    parts.map((part) => part.name),
    [name],
  );

  const listed = await listMissingSetup(project);

  const missing = listed.find(({ part }) => part === name);

  if (missing === undefined) {
    throw new Error(
      `The setup part "${name}" cannot be installed now: the project has it, or lacks what it needs`,
    );
  }

  const offered = missing.choices ?? [];

  const unknown = choices?.find((choice) => {
    return !offered.some((candidate) => candidate.name === choice);
  });

  if (unknown !== undefined) {
    throw new Error(`The setup part "${name}" offers no choice "${unknown}"`);
  }

  const chosen = (
    choices ??
    offered.filter(({ isDefault }) => isDefault).map((choice) => choice.name)
  );

  await parts.find((part) => part.name === name)?.install(chosen);
}
