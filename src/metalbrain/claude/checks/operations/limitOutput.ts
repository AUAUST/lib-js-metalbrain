import { looseObject, optional, string } from "valibot";

import { resolveHookDirectory } from "#metalbrain/hooks";
import {
  findOutputOverrun,
  validateHookPayload,
  type HookConditions,
  type HookVerdict,
} from "#metalbrain/runtimes";
import type { ClaudeHost } from "#metalbrain/claude/ports";

const payloadSchema = looseObject({
  cwd: string(),
  tool_response: looseObject({
    stdout: optional(string(), ""),
    stderr: optional(string(), ""),
  }),
});

/**
 * PostToolUse on Bash: notices a shell output past `outputLimit`, the
 * project's when left out.
 */
export async function limitOutput(
  host: ClaudeHost,
  payload: unknown,
  { outputLimit }: Partial<HookConditions> = {},
): Promise<HookVerdict | undefined> {
  const {
    cwd,
    tool_response: { stdout, stderr },
  } = validateHookPayload(payloadSchema, payload, "Claude Code");

  async function loadLimit() {
    const project = await host.loadProject(resolveHookDirectory(cwd));

    return project.loadOutputLimit();
  }

  const context = findOutputOverrun(
    `${stdout}${stderr}`,
    outputLimit ?? (await loadLimit()),
  );

  return context === undefined ? undefined : { decision: "context", context };
}
