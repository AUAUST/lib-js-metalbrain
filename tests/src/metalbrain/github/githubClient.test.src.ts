import { RequestError } from "@octokit/request-error";
import { afterEach, describe, expect, test, vi } from "vitest";

import { explainIssueBypass } from "#metalbrain/planning/issues/contract/utils/explainIssueBypass.ts";
import { createTestGithubClient } from "#tests/helpers/createTestGithubClient.ts";
import { respondJson } from "#tests/helpers/respondJson.ts";

const client = await createTestGithubClient();

function stubFetch(json: unknown) {
  const fetch = vi.fn((_url: string, _init: RequestInit) => respondJson(json));

  vi.stubGlobal("fetch", fetch);

  return fetch;
}

function sentVersions(fetch: ReturnType<typeof stubFetch>) {
  return fetch.mock.calls.map(([, init]) => {
    return new Headers(init.headers).get("x-github-api-version");
  });
}

describe("createGithubClient", () => {
  afterEach(() => {
    vi.useRealTimers();

    vi.unstubAllGlobals();
  });

  test("writes issues on the REST API version without the 2028 sunset", async () => {
    const fetch = stubFetch({ number: 1 });

    await client.request("POST /repos/{owner}/{repo}/issues", {
      owner: "o",
      repo: "r",
      title: "t",
    });

    await client.request("PATCH /repos/{owner}/{repo}/issues/{issue_number}", {
      owner: "o",
      repo: "r",
      issue_number: 1,
      body: "b",
    });

    expect(sentVersions(fetch)).toEqual(["2026-03-10", "2026-03-10"]);
  });

  test("keeps the version on paginated reads", async () => {
    const fetch = stubFetch([]);

    await client.paginate("GET /repos/{owner}/{repo}/labels", {
      owner: "o",
      repo: "r",
    });

    expect(sentVersions(fetch)).toEqual(["2026-03-10"]);
  });

  const issue = {
    owner: "o",
    repo: "r",
    issue_number: 1,
  };

  function stubFailures(fail: () => Response, count = Infinity) {
    vi.useFakeTimers();

    vi.setTimerTickMode("nextTimerAsync");

    let failures = 0;

    const fetch = vi.fn(async () => {
      failures += 1;

      return failures > count
        ? respondJson({
            data: {},
          })
        : fail();
    });

    vi.stubGlobal("fetch", fetch);

    return fetch;
  }

  function answerServerError() {
    return new Response('{"message":"Server Error"}', {
      status: 500,
      headers: { "content-type": "application/json" },
    });
  }

  function dropConnection(): never {
    throw new TypeError("fetch failed", { cause: new Error("ECONNRESET") });
  }

  function readIssue() {
    return client.request(
      "GET /repos/{owner}/{repo}/issues/{issue_number}",
      issue,
    );
  }

  test.each([
    ["a read answered 500", answerServerError, readIssue],
    ["a read whose connection dropped", dropConnection, readIssue],
    [
      "a GraphQL query",
      answerServerError,
      () => client.graphql("query { viewer { login } }"),
    ],
  ])("sends %s again", async (_name, fail, send) => {
    const fetch = stubFailures(fail, 1);

    await send();

    expect(fetch).toHaveBeenCalledTimes(2);
  });

  test("reports a failure outlasting the retries as GitHub's", async () => {
    stubFailures(answerServerError);

    await expect(readIssue()).rejects.toThrow(
      /^GitHub request GET .*\/issues\/1 failed with 500: Server Error/u,
    );
  });

  test.each([
    [
      "an issue creation",
      () => {
        return client.request("POST /repos/{owner}/{repo}/issues", {
          owner: "o",
          repo: "r",
          title: "t",
        });
      },
    ],
    [
      "a GraphQL mutation",
      () => client.graphql("mutation { createIssue { clientMutationId } }"),
    ],
  ])("sends %s once, reporting its failure", async (_name, send) => {
    const fetch = stubFailures(answerServerError);

    await expect(send()).rejects.toThrow("failed with 500");

    expect(fetch).toHaveBeenCalledOnce();
  });

  const quota = {
    "content-type": "application/json",
    "x-ratelimit-limit": "5000",
    "x-ratelimit-remaining": "0",
    "x-ratelimit-reset": String(Date.UTC(2026, 11, 28, 22, 22, 57) / 1000),
  };

  const exceeded = "API rate limit exceeded for user ID 1.";

  test.each([
    [
      "the hourly quota, whatever another counter shows",
      () => {
        return new Response(JSON.stringify({ message: exceeded }), {
          status: 403,
          headers: { ...quota, "x-ratelimit-resource": "core" },
        });
      },
      readIssue,
      /^GitHub refused GET .*\/issues\/1: GitHub's hourly quota of 5000 core requests is used up; it lifts at 2026-12-28T22:22:57\.000Z, in 26 min\..*`gh api rate_limit`/u,
    ],
    [
      "GraphQL's hourly quota, answered 200",
      () => {
        return new Response(
          JSON.stringify({
            errors: [{ type: "RATE_LIMITED", message: exceeded }],
          }),
          {
            headers: { ...quota, "x-ratelimit-resource": "graphql" },
          },
        );
      },
      () => client.graphql("query { viewer { login } }"),
      /hourly quota of 5000 graphql requests is used up; it lifts at 2026-12-28T22:22:57\.000Z/u,
    ],
    [
      "the secondary limit and its wait",
      () => {
        return new Response(
          JSON.stringify({
            message: "You have exceeded a secondary rate limit.",
          }),
          {
            status: 429,
            headers: {
              "content-type": "application/json",
              "retry-after": "120",
            },
          },
        );
      },
      readIssue,
      /secondary limit, on requests sent close together, is hit; it lifts at 2026-12-28T21:59:00\.000Z, in 2 min$/u,
    ],
    [
      "the secondary limit when GitHub states no wait",
      () => {
        return new Response(
          JSON.stringify({
            message: "You have exceeded a secondary rate limit.",
          }),
          { status: 403, headers: quota },
        );
      },
      readIssue,
      /secondary limit.*GitHub states no end: wait at least a minute$/u,
    ],
  ])("names %s, sending once", async (_name, fail, send, message) => {
    vi.useFakeTimers({
      now: Date.UTC(2026, 11, 28, 21, 57),
      toFake: ["Date"],
    });

    const fetch = vi.fn(() => Promise.resolve(fail()));

    vi.stubGlobal("fetch", fetch);

    const error = await send().catch((thrown: unknown) => thrown);

    expect(error).toHaveProperty("message", expect.stringMatching(message));

    expect(error).not.toBeInstanceOf(RequestError);

    expect(explainIssueBypass("read", error)).toBeUndefined();

    expect(fetch).toHaveBeenCalledOnce();
  });
});
