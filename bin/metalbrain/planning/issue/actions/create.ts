import { createDraft } from "#tools/planning/drafts";
import type { CommandHost } from "#workflows/commands";

export default async function (
  host: CommandHost,
  type: string,
  options: {
    slug?: string | undefined;
    repo?: string | undefined;
    parent?: string | undefined;
    after?: string | undefined;
  },
): Promise<void> {
  const project = await host.loadProject();

  await createDraft(await project.loadPlanning(), type, options);

  await project.settle();
}
