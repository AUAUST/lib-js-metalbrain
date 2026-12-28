import { renderDenseEntry } from "@auaust/extendo/reports";

import { backlog } from "#tools/records/backlog/constants";
import { readDebtLine } from "#tools/records/debt";
import { formatRecordTree } from "#tools/records/kinds";
import { findSimilarRecords } from "#tools/records/store";
import { openedProjects } from "#workflows/hosting/services/openedProjects.ts";
import type { HostedProject } from "#workflows/hosting/types";

/**
 * Least similarity, from 0 to 1, at which an entry relates to a commit.
 */
// @debt a commit subject makes a text query of two or three leaves, whose similarities run higher than a whole entry's, so commits keep their own threshold instead of a similarity normalized by query length
const commitSimilarityThreshold = 0.4;

/**
 * The backlog entries of `project` a commit may relate to, as printed lines;
 * none when nothing relates.
 *
 * @throws {Error} A record file is invalid.
 */
export async function findRelatedRecords(
  project: HostedProject,
  {
    subject,
    files,
    added,
  }: {
    /**
     * What the commit does, without its type.
     */
    readonly subject: string;
    /**
     * The files it touches, from the project's root.
     */
    readonly files: readonly string[];
    /**
     * The lines it adds, whose debt markers count as its subject does.
     */
    readonly added: readonly string[];
  },
): Promise<readonly string[]> {
  const { filesystem } = openedProjects.read(project);

  const related = await findSimilarRecords(filesystem, [backlog], {
    texts: [
      subject,
      ...added.flatMap((line) => {
        return readDebtLine(line) ?? [];
      }),
    ],
    files,
    threshold: commitSimilarityThreshold,
  });

  return related.length === 0
    ? []
    : renderDenseEntry(formatRecordTree(related.map(({ record }) => record)));
}
