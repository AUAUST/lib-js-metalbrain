import { appendFile, mkdir } from "node:fs/promises";
import { join } from "node:path";

import { takeHookNotices } from "#metalbrain/claude/hooks/operations/takeHookNotices.ts";
import { parseHookOrigin } from "#metalbrain/claude/hooks/utils/parseHookOrigin.ts";
import {
  findHookCause,
  mainAgent,
  omitHostTime,
  readHookCalls,
  readHookTrace,
  sumHookTimes,
  type HookCall,
  type HookTrace,
} from "#metalbrain/hooks";
import {
  hookNoticesFile,
  hooksExtension,
  slowHookTime,
  statsDirectory,
} from "#metalbrain/hooks/constants";
import type { Directory } from "#types";

function formatSeconds(milliseconds: number): string {
  return `${(milliseconds / 1000).toFixed(1)} s`;
}

/**
 * Appends the hook call `trace` measures to its agent's `.hooks.jsonl` file.
 * Returns what to tell the user: waiting notices, and that the call, host's
 * checks aside, passed `slowHookTime`, once a session for each check and cause.
 * A subagent's waits for the main session, the only one read.
 */
export async function recordHookCall(
  root: Directory,
  payload: unknown,
  hook: Pick<HookCall, "event" | "check" | "outcome">,
  trace: HookTrace = readHookTrace(),
): Promise<string | undefined> {
  const origin = parseHookOrigin(payload);

  if (origin === undefined) {
    return;
  }

  const { session, agent, role, call } = origin;

  const directory = join(root, statsDirectory, session);

  const counted = sumHookTimes(omitHostTime(trace));

  const cause = findHookCause(counted);

  async function isNews(): Promise<boolean> {
    const calls = await readHookCalls(directory);

    return !calls.some(({ check, notified }) => {
      return check === hook.check && notified === cause.name;
    });
  }

  const notifies = (
    hook.check !== undefined && counted.total > slowHookTime && (await isNews())
  );

  const recorded: HookCall = {
    start: new Date(performance.timeOrigin).toISOString(),
    ...hook,
    ...call,
    ...sumHookTimes(trace),
    ...(notifies ? { notified: cause.name } : {}),
  };

  const isMain = agent === mainAgent;

  const holder = isMain
    ? "the agent"
    : `the ${role === undefined ? "" : `${role} `}subagent \`${agent}\``;

  const notice = notifies
    ? `metalbrain's ${hook.check} hook held ${holder} ${formatSeconds(counted.total)}, the host's checks aside, ${formatSeconds(cause.duration)} of it for ${cause.name}: \`pnpm metalbrain agents hooks ${session}\` shows where each call's time went.`
    : undefined;

  await mkdir(directory, { recursive: true });

  if (notice !== undefined && !isMain) {
    await appendFile(join(directory, hookNoticesFile), `${notice}\n`);
  }

  await appendFile(
    join(directory, `${agent}${hooksExtension}`),
    `${JSON.stringify(recorded)}\n`,
  );

  if (!isMain || hook.check === undefined) {
    return;
  }

  const waiting = await takeHookNotices(directory);

  const notices = [waiting, notice].filter((text) => text !== undefined);

  return notices.length === 0 ? undefined : notices.join("\n");
}
