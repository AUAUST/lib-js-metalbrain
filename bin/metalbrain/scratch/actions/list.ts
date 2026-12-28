import { getRunContext } from "@auaust/extendo";

import { formatMarkdownTable } from "#foundation/markdown";
import { resolveMainWorktree } from "#metalbrain/git/worktrees";
import { findAgentSession } from "#metalbrain/runtimes";
import {
  checkScratchCopy,
  formatBytes,
  readScratchContent,
  readScratchCopies,
  type ScratchCopy,
} from "#metalbrain/scratch";
import type { CommandHost } from "#metalbrain/commands";

async function describeSize(copy: ScratchCopy): Promise<string> {
  const check = await checkScratchCopy(copy);

  if (check.state === "missing") {
    return "gone";
  }

  if (check.state === "unproven") {
    return `not its own: ${check.reason}`;
  }

  const { entries, bytes } = await readScratchContent(copy.path);

  return `${formatBytes(bytes)}, ${entries} entries`;
}

export default async function (host: CommandHost): Promise<void> {
  const project = await host.loadProject(
    await resolveMainWorktree(process.cwd()),
  );

  const current = findAgentSession(await project.loadRuntimes(), process.env);

  const copies = await readScratchCopies(await project.loadStatsDirectory());

  const rows: string[][] = [];

  for (const copy of copies) {
    rows.push([
      copy.path,
      copy.session === current ? "this one" : copy.session,
      copy.created,
      await describeSize(copy),
      copy.outside ?? "",
    ]);
  }

  getRunContext().reporter.log(
    rows.length === 0
      ? "No scratch copy recorded"
      : formatMarkdownTable(
          ["Path", "Session", "Created", "Size", "Outside the scratchpad"],
          rows,
        ),
  );
}
