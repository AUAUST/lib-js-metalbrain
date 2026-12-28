import {
  array,
  nullish,
  number,
  object,
  picklist,
  string,
  unknown,
} from "valibot";

import { isArray } from "@auaust/toolkit";

import { validate } from "#foundation/validation";
import {
  fetchLinkedIssues,
  readApiIssue,
  splitRepository,
} from "#metalbrain/planning/issues/api";
import { readFieldValues } from "#metalbrain/planning/issues/contract/utils/readFieldValues.ts";
import type {
  FetchedIssue,
  IssueAccess,
} from "#metalbrain/planning/issues/contract/types";

const issueSchema = object({
  id: number(),
  node_id: string(),
  number: number(),
  title: string(),
  body: nullish(string()),
  state: picklist(["open", "closed"]),
  state_reason: nullish(string()),
  type: nullish(object({ name: string() })),
  labels: nullish(array(object({ name: string() })), []),
  issue_field_values: nullish(array(unknown()), []),
  parent_issue_url: nullish(string()),
  sub_issues_summary: object({ total: number() }),
  issue_dependencies_summary: object({ total_blocked_by: number() }),
});

/**
 * Fetches the issue with one request, and one more for each of its lists
 * GitHub counts an item in.
 */
export async function fetchIssue(
  access: IssueAccess,
  number: number,
): Promise<FetchedIssue> {
  const { repository, client, contractNames } = access;

  const route = {
    ...splitRepository(repository),
    issue_number: number,
  };

  const { data } = await client.request(
    "GET /repos/{owner}/{repo}/issues/{issue_number}",
    route,
  );

  const checked = validate(issueSchema, data, `issue #${number}`);

  const location = { repository, number };

  const [subIssues, blockedBy] = await Promise.all([
    checked.sub_issues_summary.total === 0
      ? []
      : fetchLinkedIssues(client, location, "sub-issues"),
    checked.issue_dependencies_summary.total_blocked_by === 0
      ? []
      : fetchLinkedIssues(client, location, "blockers"),
  ]);

  const fields = readFieldValues(
    checked.issue_field_values,
    `fields of #${number}`,
  );

  const blockers = fields[contractNames.fields.blockers];

  return {
    id: checked.id,
    nodeId: checked.node_id,
    number: checked.number,
    title: checked.title,
    body: checked.body ?? "",
    state: checked.state,
    stateReason: checked.state_reason ?? undefined,
    type: checked.type?.name,
    labels: checked.labels.map(({ name }) => name),
    fields,
    blockers: isArray(blockers) ? blockers : [],
    subIssues,
    parent: checked.parent_issue_url == null
      ? undefined
      : readApiIssue(checked.parent_issue_url),
    blockedBy,
  };
}
