import type { HookHost } from "#metalbrain/commands";

import hostCheck from "#bin/metalbrain/hook/claude/actions/hostCheck.ts";

export default function (host: HookHost, check?: "gateStop"): Promise<void> {
  return check === undefined
    ? hostCheck(host, "recordRun", "Stop")
    : hostCheck(host, check, "Stop", { named: true });
}
