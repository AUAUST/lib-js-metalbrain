import { getRunContext } from "@auaust/extendo";
import { keys } from "@auaust/toolkit/object";

import { resolveMainWorktree } from "#metalbrain/git/worktrees";
import { findAgentSession } from "#metalbrain/runtimes";
import {
  formatBytes,
  hasUnsavedWork,
  previewScratchRemoval,
  removeScratchCopy,
  type UnsavedWork,
} from "#metalbrain/scratch";
import type { CommandHost } from "#metalbrain/commands";

const listedCount = 20;

function listUnsaved({ files, commits }: UnsavedWork): readonly string[] {
  const lines = [
    ...commits.map((commit) => `- commit ${commit}`),
    ...keys(files).map((file) => `- ${file}`),
  ];

  return lines.length > listedCount
    ? [
        ...lines.slice(0, listedCount),
        `- and ${lines.length - listedCount} more`,
      ]
    : lines;
}

export default async function (
  host: CommandHost,
  id: string,
  {
    confirm,
    discardUnsaved,
  }: { confirm?: string | undefined; discardUnsaved: boolean },
): Promise<void> {
  const { reporter } = getRunContext();

  const project = await host.loadProject(
    await resolveMainWorktree(process.cwd()),
  );

  const session = findAgentSession(await project.loadRuntimes(), process.env);

  if (session === undefined) {
    throw new Error(
      "Only the agent session that created a scratch copy removes it, and none runs this command",
    );
  }

  const directory = await project.loadStatsDirectory();

  const target = {
    session,
    id,
    project: project.root,
  };

  if (confirm !== undefined) {
    await removeScratchCopy(directory, {
      ...target,
      confirm,
      discardUnsaved,
    });

    reporter.log(`Scratch copy ${id} removed`);

    return;
  }

  const preview = await previewScratchRemoval(directory, target);

  if (preview === undefined) {
    return void reporter.log(
      `Its directory is gone already; to drop its record: metalbrain scratch remove ${id} --confirm gone`,
    );
  }

  const { copy, content, unsaved, stamp } = preview;

  const isUnsaved = hasUnsavedWork(unsaved);

  reporter.log(
    [
      `${copy.path}: ${formatBytes(content.bytes)}, ${content.entries} entries, created ${copy.created}`,
      ...(isUnsaved
        ? ["", "Unsaved work, lost with it:", ...listUnsaved(unsaved)]
        : []),
      "",
      `Nothing removed yet. To remove it: metalbrain scratch remove ${id} --confirm ${stamp}${isUnsaved ? " --discard-unsaved" : ""}`,
    ].join("\n"),
  );
}
