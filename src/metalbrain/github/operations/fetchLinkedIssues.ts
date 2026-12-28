import { array, number, object, picklist, string } from "valibot";

import { validate } from "#foundation/validation";
import { readApiRepository } from "#metalbrain/github/utils/readApiRepository.ts";
import { splitRepository } from "#metalbrain/github/utils/splitRepository.ts";
import type { GithubClient, LinkedIssue } from "#metalbrain/github/types";

const routes = {
  "sub-issues": "GET /repos/{owner}/{repo}/issues/{issue_number}/sub_issues",
  "blockers": "GET /repos/{owner}/{repo}/issues/{issue_number}/dependencies/blocked_by",
} as const;

const linkedSchema = array(
  object({
    id: number(),
    number: number(),
    state: picklist(["open", "closed"]),
    repository_url: string(),
  }),
);

export async function fetchLinkedIssues(
  client: GithubClient,
  location: { readonly repository: string; readonly number: number },
  link: keyof typeof routes,
): Promise<readonly LinkedIssue[]> {
  const linked = validate(
    linkedSchema,
    await client.paginate(routes[link], {
      ...splitRepository(location.repository),
      issue_number: location.number,
    }),
    `${link} of ${location.repository}#${location.number}`,
  );

  return linked.map(({ repository_url, ...issue }) => {
    return { ...issue, repository: readApiRepository(repository_url) };
  });
}
