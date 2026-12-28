import { cache } from "@auaust/toolkit/function";

import { loadInstructionInputs } from "#metalbrain/commands";
import { openedProjects } from "#metalbrain/hosting/services/openedProjects.ts";
import { createReferenceFiller } from "#metalbrain/runtimes";
import type { HostedProject } from "#metalbrain/hosting/types";

const loadFiller = cache(async (project: HostedProject) => {
  return createReferenceFiller(
    await loadInstructionInputs(openedProjects.read(project)),
  );
});

/**
 * The text a `@reference` block of `file` holds, or why nothing resolves
 * its reference.
 *
 * @throws {Error} `args` name no single reference.
 */
export async function fillReference(
  project: HostedProject,
  {
    args,
    file,
  }: {
    /**
     * What the block's marker states after `@reference`.
     */
    readonly args: readonly string[];
    /**
     * The file holding the block, from the project's root.
     */
    readonly file: string;
  },
): Promise<{ readonly body: string } | { readonly unresolved: string }> {
  const fill = await loadFiller(project);

  return fill(args, file);
}
