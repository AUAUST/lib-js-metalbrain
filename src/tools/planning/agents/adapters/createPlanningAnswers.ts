import type { HookAnswer } from "#hooks";
import type { PlanningAnswerHost } from "#tools/planning/agents/ports";

/**
 * Planning's answers to the events of a run, reading the project from `host`.
 */
export function createPlanningAnswers(
  host: PlanningAnswerHost,
): readonly [
  HookAnswer<"command"> & { readonly when: { readonly pattern: string } },
  HookAnswer<"dispatch">,
] {
  return [
    {
      event: "command",
      name: "issueWrites",
      owner: "planning",
      when: {
        pattern: String.raw`^(?=[\s\S]*\bgh\b)[\s\S]*[iI][sS][sS][uU][eE]`,
      },
      async load() {
        const {
          checkIssueWrite,
        } = await import("#tools/planning/agents/operations/checkIssueWrite.ts");

        return (moment) => checkIssueWrite(host, moment);
      },
    },
    {
      event: "dispatch",
      name: "issueDispatch",
      owner: "planning",
      async load() {
        const {
          checkAgentDispatch,
        } = await import("#tools/planning/agents/operations/checkAgentDispatch.ts");

        return async ({ directory, role, brief }) => {
          const reason = await checkAgentDispatch(
            await host.loadBriefHost(directory),
            role,
            brief,
          );

          return reason === undefined
            ? undefined
            : { decision: "deny", reason };
        };
      },
    },
  ];
}
