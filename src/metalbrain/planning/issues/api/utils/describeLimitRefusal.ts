import { isNumber, isString } from "@auaust/toolkit";

import { isLimitRefusal } from "#metalbrain/planning/issues/api/utils/isLimitRefusal.ts";

interface GithubAnswer {
  readonly headers: Readonly<Record<string, string | number | undefined>>;
  readonly message: string;
}

const minute = 60_000;

function describeLift(time: number | undefined, now: number): string {
  if (time === undefined) {
    return "GitHub states no end: wait at least a minute";
  }

  const minutes = Math.max(1, Math.ceil((time - now) / minute));

  return `it lifts at ${new Date(time).toISOString()}, in ${minutes} min`;
}

function readSeconds(header: string | number | undefined): number | undefined {
  const seconds = isString(header) && header !== "" ? Number(header) : header;

  return isNumber(seconds) && Number.isFinite(seconds)
    ? seconds * 1000
    : undefined;
}

/**
 * Which of GitHub's limits refused a request and when it lifts, from `now`;
 * `undefined` when the answer is no limit's refusal.
 */
export function describeLimitRefusal(
  { headers, message }: GithubAnswer,
  now: number,
): string | undefined {
  if (!isLimitRefusal({ message })) {
    return;
  }

  const wait = readSeconds(headers["retry-after"]);

  const retry = wait === undefined ? undefined : now + wait;

  if (/secondary/iu.test(message)) {
    return `GitHub's secondary limit, on requests sent close together, is hit; ${describeLift(retry, now)}`;
  }

  const quota = headers["x-ratelimit-limit"];

  const resource = headers["x-ratelimit-resource"];

  const name = [quota, resource].filter((part) => part !== undefined).join(" ");

  return `GitHub's hourly quota${name === "" ? "" : ` of ${name} requests`} is used up; ${describeLift(retry ?? readSeconds(headers["x-ratelimit-reset"]), now)}. GitHub counts some routes apart, so \`gh api rate_limit\` may still show requests left`;
}
