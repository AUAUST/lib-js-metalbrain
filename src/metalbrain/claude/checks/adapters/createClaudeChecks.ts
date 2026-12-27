import type { ClaudeHost } from "#metalbrain/claude/ports";
import type { HostChecks } from "#metalbrain/runtimes";

/**
 * The checks Claude Code's hook events run over `host`, each loading its
 * code when called.
 */
export function createClaudeChecks(host: ClaudeHost): HostChecks {
  return {
    async startRun(payload, context) {
      const {
        startRun,
      } = await import("#metalbrain/claude/checks/operations/startRun.ts");

      await startRun(payload, context);
    },

    async recordRun(payload, context) {
      const {
        recordRun,
      } = await import("#metalbrain/claude/checks/operations/recordRun.ts");

      await recordRun(host, payload, context);
    },

    async guardToolUse(payload, context) {
      const {
        guardToolUse,
      } = await import("#metalbrain/claude/checks/operations/guardToolUse.ts");

      return guardToolUse(host, payload, context);
    },

    async settleShellCall(payload, context) {
      const {
        settleShellCall,
      } = await import("#metalbrain/claude/checks/operations/settleShellCall.ts");

      await settleShellCall(payload, context);
    },

    async limitOutput(payload) {
      const {
        limitOutput,
      } = await import("#metalbrain/claude/checks/operations/limitOutput.ts");

      return limitOutput(host, payload);
    },

    async lintEdit(payload) {
      const {
        lintEdit,
      } = await import("#metalbrain/claude/checks/operations/lintEdit.ts");

      return lintEdit(host, payload);
    },

    async gateStop(payload, context) {
      const {
        gateStop,
      } = await import("#metalbrain/claude/checks/operations/gateStop.ts");

      return gateStop(host, payload, context);
    },
  };
}
