import {
  logToolCall,
  parseToolPayload,
  shareReport,
} from "#metalbrain/claude/hooks";
import {
  isFiniteNumber,
  parseAnswerConditions,
  type HookContext,
} from "#metalbrain/hooks";
import type { ClaudeHost } from "#metalbrain/claude";
import type { HookHost } from "#metalbrain/commands";

import answer from "#bin/metalbrain/hook/claude/actions/answer.ts";

async function settleShellCall(
  claude: ClaudeHost,
  payload: unknown,
  context: HookContext,
): Promise<void> {
  const { createClaudeChecks } = await import("#metalbrain/claude/checks");

  await createClaudeChecks(claude).settleShellCall(payload, context);
}

function readLimit(limit: string): number {
  const characters = Number(limit);

  if (!isFiniteNumber(characters)) {
    throw new Error(`Invalid output limit: ${limit}`);
  }

  return characters;
}

export default async function (
  host: HookHost,
  check: "limitOutput" | "lintEdit" | undefined,
  { limit, when }: { limit?: string | undefined; when?: string | undefined },
): Promise<void> {
  if (check !== undefined) {
    const {
      default: hostCheck,
    } = await import("#bin/metalbrain/hook/claude/actions/hostCheck.ts");

    return hostCheck(host, check, "PostToolUse", {
      named: true,
      ...(limit === undefined ? {} : { outputLimit: readLimit(limit) }),
      ...(when === undefined ? {} : { answers: parseAnswerConditions(when) }),
    });
  }

  return answer(
    host,
    { words: ["PostToolUse"], event: "PostToolUse" },
    async (input, context, claude) => {
      const payload = parseToolPayload(input);

      await Promise.all([
        logToolCall(payload, context),
        shareReport(claude, payload, process.cwd()),
        payload.tool === "Bash"
          ? settleShellCall(claude, input, context)
          : undefined,
      ]);
    },
  );
}
