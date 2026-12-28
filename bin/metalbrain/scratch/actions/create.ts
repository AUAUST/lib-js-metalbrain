import { resolve } from "node:path";

import { getRunContext } from "@auaust/extendo";

import { resolveMainWorktree } from "#metalbrain/git/worktrees";
import { findAgentSession } from "#metalbrain/runtimes";
import { createScratchCopy } from "#metalbrain/scratch";
import type { CommandHost } from "#metalbrain/commands";

export default async function (
  host: CommandHost,
  parent: string,
  { outside }: { outside?: string | undefined },
): Promise<void> {
  if (parent.trim() === "" || outside?.trim() === "") {
    throw new Error("The parent directory and the reason cannot be empty");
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
  } = await createScratchCopy(await project.loadStatsDirectory(), {
    parent: resolve(parent),
    session,
    outside,
  });

  getRunContext().reporter.log(
    `${copy.path}\n\nOnce done with it: metalbrain scratch remove ${id}`,
  );
}
