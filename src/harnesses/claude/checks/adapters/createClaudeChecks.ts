import { isShortOutput } from "#harnesses/claude/checks/utils/isShortOutput.ts";
import { isUnansweredEdit } from "#harnesses/claude/checks/utils/isUnansweredEdit.ts";
import { isUnguardedCall } from "#harnesses/claude/checks/utils/isUnguardedCall.ts";
import { measureHookAnswer } from "#hooks";
import type { ClaudeHost } from "#harnesses/claude/ports";
import type { HookConditions, HostChecks } from "#runtimes";

/**
 * The checks Claude Code's hook events run over `host`, each loaded only for a
 * call `conditions` leave to it; one left out is read from the project.
 */
export function createClaudeChecks(
  host: ClaudeHost,
  conditions: Partial<HookConditions> = {},
): HostChecks {
  return {
    async startRun(payload, context) {
      const {
        startRun,
      } = await import("#harnesses/claude/checks/operations/startRun.ts");

      await startRun(payload, context);
    },

    async recordRun(payload, context) {
      const {
        recordRun,
      } = await import("#harnesses/claude/checks/operations/recordRun.ts");

      await recordRun(host, payload, context);
    },

    async guardToolUse(payload, context) {
      if (isUnguardedCall(payload, context.root, conditions)) {
        return;
      }

      const {
        guardToolUse,
      } = await import("#harnesses/claude/checks/operations/guardToolUse.ts");

      return guardToolUse(host, payload, context, conditions);
    },

    async settleShellCall(payload, context) {
      const {
        settleShellCall,
      } = await import("#harnesses/claude/checks/operations/settleShellCall.ts");

      await settleShellCall(host, payload, context);
    },

    async limitOutput(payload) {
      if (isShortOutput(payload, conditions)) {
        return;
      }

      return measureHookAnswer(
        { name: "outputLimit", owner: "core" },
        async () => {
          const {
            limitOutput,
          } = await import("#harnesses/claude/checks/operations/limitOutput.ts");

          return limitOutput(host, payload, conditions);
        },
      );
    },

    async lintEdit(payload, context) {
      if (isUnansweredEdit(payload, context.root, conditions)) {
        return;
      }

      const {
        lintEdit,
      } = await import("#harnesses/claude/checks/operations/lintEdit.ts");

      return lintEdit(host, payload, context, conditions);
    },

    async gateStop(payload, context) {
      const {
        gateStop,
      } = await import("#harnesses/claude/checks/operations/gateStop.ts");

      return gateStop(host, payload, context);
    },
  };
}
