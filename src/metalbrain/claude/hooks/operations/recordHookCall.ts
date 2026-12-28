import { appendFile, mkdir } from "node:fs/promises";
import { join } from "node:path";

import { parseHookOrigin } from "#metalbrain/claude/hooks/utils/parseHookOrigin.ts";
import {
  findHookCause,
  readHookCalls,
  readHookTimes,
  type HookCall,
} from "#metalbrain/hooks";
import {
  hooksExtension,
  slowHookTime,
  statsDirectory,
} from "#metalbrain/hooks/constants";
import type { Directory } from "#types";

function formatSeconds(milliseconds: number): string {
  return `${(milliseconds / 1000).toFixed(1)} s`;
}

/**
 * Appends the hook call this process runs to its agent's `.hooks.jsonl` file
 * under the session's stats. Returns what to tell the user when it held the agent
 * past `slowHookTime`, once a session for each check and cause.
 */
export async function recordHookCall(
  root: Directory,
  payload: unknown,
  hook: Pick<HookCall, "event" | "check" | "outcome">,
): Promise<string | undefined> {
  const origin = parseHookOrigin(payload);

  if (origin === undefined) {
    return;
  }

  const { session, agent, call } = origin;

  const directory = join(root, statsDirectory, session);

  const times = readHookTimes();

  const cause = findHookCause(times);

  async function isNews(): Promise<boolean> {
    const calls = await readHookCalls(directory);

    return !calls.some(({ check, notified }) => {
      return check === hook.check && notified === cause.name;
    });
  }

  const notifies = (
    hook.check !== undefined && times.total > slowHookTime && (await isNews())
  );

  const recorded: HookCall = {
    start: new Date(performance.timeOrigin).toISOString(),
    ...hook,
    ...call,
    ...times,
    ...(notifies ? { notified: cause.name } : {}),
  };

  await mkdir(directory, { recursive: true });

  await appendFile(
    join(directory, `${agent}${hooksExtension}`),
    `${JSON.stringify(recorded)}\n`,
  );

  return notifies
    ? `metalbrain's ${hook.check} hook held the agent ${formatSeconds(times.total)}, ${formatSeconds(cause.duration)} of it for ${cause.name}: \`pnpm metalbrain agents hooks ${session}\` shows where each call's time went.`
    : undefined;
}
