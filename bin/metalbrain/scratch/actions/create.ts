import { resolve } from "node:path";

import { getRunContext } from "@auaust/extendo";

import { findAgentSession } from "#runtimes";
import { resolveMainWorktree } from "#tools/git/worktrees";
import { createScratchCopy } from "#tools/scratch";
import type { CommandHost } from "#workflows/commands";

export default async function (
  host: CommandHost,
  parent: string,
  {
    outside,
    from,
  }: { outside?: string | undefined; from?: string | undefined },
): Promise<void> {
  if ([parent, outside, from].some((value) => value?.trim() === "")) {
    throw new Error(
      "The parent directory, the reason and the project cannot be empty",
    );
  }

  const project = await host.loadProject(
    await resolveMainWorktree(process.cwd()),
  );

  const session = findAgentSession(await project.loadRuntimes(), process.env);

  if (session === undefined) {
    throw new Error(
      "Only an agent session owns scratch copies, and none runs this command",
    );
  }

  const {
    id,
    copy,
    skipped,
  } = await createScratchCopy(await project.loadStatsDirectory(), {
    parent: resolve(parent),
    session,
    outside,
    from: from === undefined ? undefined : resolve(from),
  });

  getRunContext().reporter.log(
    [
      copy.path,
      ...(skipped.length === 0
        ? []
        : ["", `Left out, as nested repositories: ${skipped.join(", ")}`]),
      "",
      `Once done with it: metalbrain scratch remove ${id}`,
    ].join("\n"),
  );
}
