import { fetchIssue } from "#tools/planning/contract/operations/fetchIssue.ts";
import { findAncestors } from "#tools/planning/contract/operations/findAncestors.ts";
import { findMissingReferences } from "#tools/planning/contract/operations/findMissingReferences.ts";
import { listLocalCommits } from "#tools/planning/contract/operations/listLocalCommits.ts";
import { checkAncestorsReadiness } from "#tools/planning/contract/utils/checkAncestorsReadiness.ts";
import { checkIssueContract } from "#tools/planning/contract/utils/checkIssueContract.ts";
import { checkIssueReadiness } from "#tools/planning/contract/utils/checkIssueReadiness.ts";
import { checkIssueSpec } from "#tools/planning/contract/utils/checkIssueSpec.ts";
import { findContractMeaning } from "#tools/planning/contract/utils/findContractMeaning.ts";
import { parseIssueBody } from "#tools/planning/contract/utils/parseIssueBody.ts";
import type {
  GithubIssue,
  IssueAccess,
  IssueAudience,
  IssueCheck,
  IssueCheckout,
  LocalCommits,
  LocatedIssue,
  RelatedIssue,
} from "#tools/planning/contract/types";

function relate(
  related: GithubIssue["subIssues"],
  commits: LocalCommits,
): readonly RelatedIssue[] {
  return related.map((issue) => {
    return {
      repository: issue.repository,
      number: issue.number,
      state: issue.state,
      closedBy: issue.state === "open" ? commits.closedBy(issue) : undefined,
    };
  });
}

export async function checkIssue(
  access: IssueAccess,
  number: number,
  audience: IssueAudience = "worker",
  {
    dispatch = false,
    checkouts = [],
  }: { dispatch?: boolean; checkouts?: readonly IssueCheckout[] } = {},
): Promise<IssueCheck> {
  const [issue, commits] = await Promise.all([
    fetchIssue(access, number),
    listLocalCommits(checkouts),
  ]);

  const parsed = parseIssueBody(issue.body);

  const { repository } = access;

  const report = {
    repository,
    subIssues: relate(issue.subIssues, commits),
    blockedBy: relate(issue.blockedBy, commits),
    towards: commits.towards({ repository, number }),
  };

  const { chain, findings } = await findAncestors(access, issue);

  const { contractNames } = access;

  function toReferencing(ancestor: LocatedIssue) {
    return { location: ancestor, parsed: parseIssueBody(ancestor.body) };
  }

  const own = {
    location: { repository, number },
    parsed,
  };

  const listMissing = await findMissingReferences(access.client, [
    ...chain.map(toReferencing),
    own,
  ]);

  const ancestorFindings = checkAncestorsReadiness(
    {
      chain,
      currentRepository: repository,
      contractNames,
      commits,
      missingReferences(ancestor) {
        return listMissing(toReferencing(ancestor));
      },
    },
    audience,
  );

  // @debt `checkIssueReadiness` skips prerequisites, the header chain and missing references for a debugger outside dispatch; readiness could take the checks it runs apart from the audience.
  if (audience === "debugger" && !dispatch) {
    findings.push(
      ...checkIssueReadiness(
        {
          issue,
          repository,
          currentRepository: repository,
          contractNames,
          parsed,
          ancestors: [],
          missingReferences: [],
          commits,
        },
        audience,
      ),
      ...ancestorFindings,
    );

    return { findings, ...report };
  }

  const [topmost] = chain;

  findings.push(
    ...(audience === "worker"
      ? checkIssueContract(
          issue.body,
          findContractMeaning(contractNames, issue.type),
          contractNames,
          { subIssues: issue.subIssues.length, complete: true },
        )
      : []),
    ...checkIssueReadiness(
      {
        issue,
        repository,
        currentRepository: repository,
        contractNames,
        parsed,
        ancestors: chain,
        missingReferences: listMissing(own),
        commits,
        dispatch,
      },
      audience,
    ),
    ...checkIssueSpec(parsed, {
      plan: topmost?.type === contractNames.types.plan
        ? parseIssueBody(topmost.body)
        : undefined,
      trivial: (
        issue.fields[contractNames.fields.complexity] ===
        contractNames.options.trivial
      ),
      subIssues: issue.subIssues.length,
    }),
    ...ancestorFindings,
  );

  return { findings, ...report };
}
