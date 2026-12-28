import {
  array,
  literal,
  nullable,
  object,
  record,
  safeParse,
  string,
  unknown,
} from "valibot";

import { isError } from "@auaust/toolkit/error";

import { validate } from "#foundation/validation";
import {
  isMissingResource,
  splitRepository,
  type GithubClient,
} from "#metalbrain/planning/issues/api";
import { listOwnReferences } from "#metalbrain/planning/issues/contract/utils/listOwnReferences.ts";
import { toIssueKey } from "#metalbrain/planning/issues/contract/utils/toIssueKey.ts";
import type {
  IssueLocation,
  ParsedIssueBody,
} from "#metalbrain/planning/issues/contract/types";

interface ReferencingIssue {
  readonly location: IssueLocation;
  readonly parsed: Pick<ParsedIssueBody, "references">;
}

const foundSchema = record(string(), nullable(record(string(), unknown())));

const partialSchema = object({
  errors: array(object({ type: literal("NOT_FOUND") })),
  data: foundSchema,
});

function listReferences({ location, parsed }: ReferencingIssue) {
  return listOwnReferences(parsed, location.repository).map((number) => {
    return { repository: location.repository, number };
  });
}

/**
 * What GitHub finds of `query`, `null` standing for each part it does not.
 */
async function requestFound(
  client: GithubClient,
  query: string,
  variables: Readonly<Record<string, string>>,
) {
  try {
    return validate(
      foundSchema,
      await client.graphql(query, variables),
      "referenced issues",
    );
  } catch (error) {
    const partial = safeParse(
      partialSchema,
      isError(error) ? { ...error } : {},
    );

    if (partial.success) {
      return partial.output.data;
    }

    throw error;
  }
}

/**
 * The `locations` one GraphQL request does not find.
 */
async function listUnfound(
  client: GithubClient,
  locations: readonly IssueLocation[],
): Promise<readonly IssueLocation[]> {
  const repositories = [
    ...Map.groupBy(locations, ({ repository }) => repository.toLowerCase()),
  ].map(([, group], index) => {
    return { alias: `r${index}`, group };
  });

  const variables: Record<string, string> = {};

  const selections = repositories.map(({ alias, group }) => {
    const { owner, repo } = splitRepository(group[0]?.repository ?? "");

    variables[`${alias}Owner`] = owner;
    variables[`${alias}Name`] = repo;

    const issues = group.map(({ number }) => {
      return `i${number}: issueOrPullRequest(number: ${number}) { __typename }`;
    });

    return `${alias}: repository(owner: $${alias}Owner, name: $${alias}Name) { ${issues.join(" ")} }`;
  });

  const declared = Object.keys(variables).map((name) => `$${name}: String!`);

  const found = await requestFound(
    client,
    `query (${declared.join(", ")}) { ${selections.join(" ")} }`,
    variables,
  );

  return repositories.flatMap(({ alias, group }) => {
    return group.filter(({ number }) => found[alias]?.[`i${number}`] == null);
  });
}

async function isMissing(
  client: GithubClient,
  { repository, number }: IssueLocation,
): Promise<boolean> {
  try {
    await client.request("GET /repos/{owner}/{repo}/issues/{issue_number}", {
      ...splitRepository(repository),
      issue_number: number,
    });

    return false;
  } catch (error) {
    if (isMissingResource(error)) {
      return true;
    }

    throw error;
  }
}

/**
 * Looks up at once every issue `issues` reference in their own repository, those
 * given aside, asking REST only for each GraphQL does not find, as REST follows a
 * transferred issue. Gives what lists the missing references of one of `issues`.
 */
export async function findMissingReferences(
  client: GithubClient,
  issues: readonly ReferencingIssue[],
): Promise<(issue: ReferencingIssue) => readonly number[]> {
  const known = new Set(issues.map(({ location }) => toIssueKey(location)));

  const unknown = new Map(
    issues.flatMap(listReferences).map((reference) => {
      return [toIssueKey(reference), reference] as const;
    }),
  );

  for (const key of known) {
    unknown.delete(key);
  }

  const unfound = unknown.size === 0
    ? []
    : await listUnfound(client, [...unknown.values()]);

  const missing = new Set<string>();

  await Promise.all(
    unfound.map(async (location) => {
      if (await isMissing(client, location)) {
        missing.add(toIssueKey(location));
      }
    }),
  );

  return (issue) => {
    return listReferences(issue)
      .filter((reference) => missing.has(toIssueKey(reference)))
      .map(({ number }) => number);
  };
}
