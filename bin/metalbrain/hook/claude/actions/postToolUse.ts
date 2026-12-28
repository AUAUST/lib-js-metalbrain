import {
  logToolCall,
  parseToolPayload,
  readHookPayload,
  shareReport,
} from "#metalbrain/claude/hooks";
import {
  isFiniteNumber,
  resolveMainWorktree,
  type HookContext,
} from "#metalbrain/hooks";
import type { HookHost } from "#metalbrain/commands";

async function settleShellCall(
  { loadClaude }: HookHost,
  payload: unknown,
  context: HookContext,
): Promise<void> {
  const [
    { createClaudeChecks },
    claude,
  ] = await Promise.all([import("#metalbrain/claude/checks"), loadClaude()]);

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
  { limit }: { limit?: string | undefined },
): Promise<void> {
  if (check !== undefined) {
    const {
      default: hostCheck,
    } = await import("#bin/metalbrain/hook/claude/actions/hostCheck.ts");

    return hostCheck(host, check, "PostToolUse", {
      ...(limit === undefined ? {} : { outputLimit: readLimit(limit) }),
    });
  }

  const time = Date.now();

  const input = await readHookPayload();

  const payload = parseToolPayload(input);

  const project = process.cwd();

  const root = await resolveMainWorktree(project);

  const context = { root, time };

  await Promise.all([
    logToolCall(payload, context),
    shareReport(payload, project),
    payload.tool === "Bash" ? settleShellCall(host, input, context) : undefined,
  ]);
}
