import {
  logToolCall,
  parseToolPayload,
  readHookPayload,
  shareReport,
} from "#metalbrain/claude/hooks";
import { resolveMainWorktree, type HookContext } from "#metalbrain/hooks";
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

export default async function (
  host: HookHost,
  check?: "limitOutput" | "lintEdit",
): Promise<void> {
  if (check !== undefined) {
    const {
      default: hostCheck,
    } = await import("#bin/metalbrain/hook/claude/actions/hostCheck.ts");

    return hostCheck(host, check, "PostToolUse");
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
