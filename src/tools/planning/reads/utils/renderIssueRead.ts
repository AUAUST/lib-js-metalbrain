import { assemble } from "@auaust/toolkit/array";

import { omitEntryNotes } from "#tools/planning/reads/utils/omitEntryNotes.ts";
import { renderIssueBody } from "#tools/planning/reads/utils/renderIssueBody.ts";
import { renderIssueComments } from "#tools/planning/reads/utils/renderIssueComments.ts";
import { renderIssueGist } from "#tools/planning/reads/utils/renderIssueGist.ts";
import { selectIssueSections } from "#tools/planning/reads/utils/selectIssueSections.ts";
import type { IssueRead } from "#tools/planning/reads/types";

/**
 * The named sections, else the gist and the body within `limit` characters, then
 * the comments when asked for, leaving out the notes of removed entries unless
 * `notes` asks for them.
 *
 * @throws {Error} When the issue lacks every named section, listing its sections.
 */
export function renderIssueRead(
  given: IssueRead,
  {
    sections,
    comments,
    notes = false,
    limit,
  }: {
    readonly sections: readonly string[];
    readonly comments: boolean;
    readonly notes?: boolean;
    readonly limit: number;
  },
): string {
  const read = notes ? given : { ...given, body: omitEntryNotes(given.body) };

  if (sections.length > 0) {
    return assemble(
      [selectIssueSections(read, sections)],
      comments && [renderIssueComments(read)],
    ).join("\n\n");
  }

  const gist = renderIssueGist(read);

  return assemble(
    [gist, renderIssueBody(read, Math.max(limit - gist.length, 0))],
    comments && [renderIssueComments(read)],
  ).join("\n\n");
}
