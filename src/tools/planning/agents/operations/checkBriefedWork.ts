import { describeThrown } from "#foundation/thrown";
import { createIssueParser } from "#runtimes";
import { createGithubClient, isMissingResource } from "#tools/github";
import {
  checkIssue,
  isBlockingFinding,
  type IssueAudience,
} from "#tools/planning/contract";
import { checkDraftFile } from "#tools/planning/drafts";
import type { BriefHost } from "#tools/planning/agents/ports";

function formatFindings(
  subject: string,
  role: string,
  messages: readonly string[],
) {
  return `${subject} is not ready for a ${role}; settle each point, or leave it out of the brief:\n${messages
    .map((message) => `- ${message}`)
    .join("\n")}`;
}

async function explainReadFailure(
  error: unknown,
  repository: string,
  repositories: () => Promise<ReadonlyMap<string, string>>,
) {
  const reason = describeThrown(error);

  if (!isMissingResource(error)) {
    return reason;
  }

  const registry = await repositories();

  const registered = [...registry.values()];

  const known = registered.some((name) => {
    return name.toLowerCase() === repository.toLowerCase();
  });

  return known
    ? reason
    : `${reason}; \`${repository}\` is not a registered repository: ${registered.join(", ") || "none"}`;
}

/**
 * The findings for the briefed role, none when a debugger's work beside other
 * work is ready for a worker.
 */
async function listRoleFindings(
  role: IssueAudience,
  takesWorkerIssues: boolean,
  list: (audience: IssueAudience) => Promise<readonly { message: string }[]>,
) {
  const findings = await list(role);

  if (findings.length === 0 || !takesWorkerIssues) {
    return findings;
  }

  const workerFindings = await list("worker");

  return workerFindings.length === 0 ? [] : findings;
}

async function createIssueChecker(
  host: BriefHost,
  role: IssueAudience,
  takesWorkerIssues: boolean,
) {
  const {
    options: { contract: contractNames, repositories },
  } = await host.loadPlanning();

  const checkouts = await host.loadCheckouts();

  // @debt short names resolve against the caller's registry, while the stop hook of an agent dispatched to another checkout reads that checkout's
  const parseIssue = createIssueParser(await host.loadReferences());

  return async (value: string): Promise<string | undefined> => {
    let issue;

    try {
      issue = await parseIssue(value);
    } catch (error) {
      return `\`Issue: ${value}\` could not be resolved: ${describeThrown(error)}`;
    }

    if (issue === undefined) {
      return `write the line \`Issue: ${value}\` as a reference to an issue, such as \`Issue: 123\`, \`Issue: <repo>.123\` or \`Issue: <owner>/<repo>#123\``;
    }

    const subject = `${issue.repository}#${issue.number}`;

    try {
      const client = await createGithubClient();

      const listBlockingFindings = async (audience: IssueAudience) => {
        const { findings } = await checkIssue(
          {
            repository: issue.repository,
            client,
            contractNames,
          },
          issue.number,
          audience,
          {
            dispatch: true,
            checkouts,
          },
        );

        return findings.filter(isBlockingFinding);
      };

      const findings = await listRoleFindings(
        role,
        takesWorkerIssues,
        listBlockingFindings,
      );

      return findings.length === 0
        ? undefined
        : formatFindings(
            subject,
            role,
            findings.map(({ message }) => message),
          );
    } catch (error) {
      const reason = await explainReadFailure(
        error,
        issue.repository,
        repositories,
      );

      return `${subject} could not be checked for a ${role}: ${reason}`;
    }
  };
}

async function checkBriefedDraft(
  host: BriefHost,
  role: IssueAudience,
  takesWorkerIssues: boolean,
  value: string,
): Promise<string | undefined> {
  const planning = await host.loadPlanning();

  const findings = await listRoleFindings(
    role,
    takesWorkerIssues,
    (audience) => {
      return checkDraftFile(planning, value, audience);
    },
  );

  return findings.length === 0
    ? undefined
    : formatFindings(
        `\`${value}\``,
        role,
        findings.map(({ message }) => message),
      );
}

/**
 * Lists why the issues and local drafts a brief names are not ready for `role`,
 * a debugger's passing when ready for a worker where `takesWorkerIssues`.
 */
export async function checkBriefedWork(
  host: BriefHost,
  role: IssueAudience,
  takesWorkerIssues: boolean,
  {
    issues,
    drafts,
  }: {
    readonly issues: readonly string[];
    readonly drafts: readonly string[];
  },
): Promise<readonly string[]> {
  const checkBriefedIssue = issues.length === 0
    ? undefined
    : await createIssueChecker(host, role, takesWorkerIssues);

  const reasons = await Promise.all([
    ...issues.map((value) => {
      return checkBriefedIssue?.(value);
    }),
    ...drafts.map((value) => {
      return checkBriefedDraft(host, role, takesWorkerIssues, value);
    }),
  ]);

  return reasons.filter((reason) => reason !== undefined);
}
