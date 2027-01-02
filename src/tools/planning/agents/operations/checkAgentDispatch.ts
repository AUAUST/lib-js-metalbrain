import { checkBriefLevel, readBriefLines } from "#runtimes";
import type { BriefHost } from "#tools/planning/agents/ports";

const workLinePattern = /^[ \t]*(Issue|Draft):/gm;

/**
 * Denies a brief to an agent the project defines naming no thoroughness level,
 * then checks each issue and local draft a worker or debugger brief names on its
 * opening lines, a debugger's among several passing when ready for a worker, and
 * denies one naming either elsewhere.
 */
export async function checkAgentDispatch(
  host: BriefHost,
  role: string,
  brief: string,
): Promise<string | undefined> {
  const unleveled = await checkBriefLevel(
    () => host.loadInstructions(),
    role,
    brief,
  );

  if (unleveled !== undefined) {
    return unleveled;
  }

  if (role !== "worker" && role !== "debugger") {
    return;
  }

  const named = Array.from(brief.matchAll(workLinePattern), ([, kind]) => kind);

  const [first] = named;

  if (first === undefined) {
    return;
  }

  if (!/^(?:Issue|Draft):/.test(brief)) {
    return `move the \`${first}:\` line to the first line of the brief`;
  }

  const issues = readBriefLines(brief, "Issue");

  const drafts = readBriefLines(brief, "Draft");

  const misplaced = named[issues.length + drafts.length];

  if (misplaced !== undefined) {
    return `move each \`${misplaced}:\` line among the opening \`<Name>:\` lines of the brief, which alone are checked, or reword it when it names no work of the agent`;
  }

  const works = named.length + readBriefLines(brief, "Backlog").length;

  const takesWorkerIssues = role === "debugger" && works > 1;

  const {
    checkBriefedWork,
  } = await import("#tools/planning/agents/operations/checkBriefedWork.ts");

  const denials = await checkBriefedWork(host, role, takesWorkerIssues, {
    issues,
    drafts,
  });

  return denials.length === 0 ? undefined : denials.join("\n\n");
}
