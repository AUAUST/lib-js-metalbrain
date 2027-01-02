import { getRunContext } from "@auaust/extendo";

import {
  readIssue,
  readIssueTree,
  renderIssueRead,
  renderIssueTree,
} from "#tools/planning/reads";
import type { CommandHost } from "#workflows/commands";

export default async function (
  host: CommandHost,
  reference: string,
  sections: readonly string[],
  {
    comments,
    notes,
    tree,
  }: { comments: boolean; notes: boolean; tree: boolean },
): Promise<void> {
  const { reporter } = getRunContext();

  const project = await host.loadProject();

  const planning = await project.loadPlanning();

  const outputLimit = await project.loadOutputLimit();

  reporter.log(
    tree
      ? renderIssueTree(await readIssueTree(planning, reference), {
          sections,
          comments,
          notes,
        })
      : renderIssueRead(await readIssue(planning, reference), {
          sections,
          comments,
          notes,
          limit: outputLimit,
        }),
  );
}
