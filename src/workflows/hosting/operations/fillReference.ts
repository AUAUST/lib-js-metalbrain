import { cache } from "@auaust/toolkit/function";

import { createReferenceFiller } from "#runtimes";
import { loadInstructionInputs } from "#workflows/commands";
import { openedProjects } from "#workflows/hosting/services/openedProjects.ts";
import type { HostedProject } from "#workflows/hosting/types";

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
