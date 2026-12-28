import { Octokit } from "@octokit/core";
import { paginateRest } from "@octokit/plugin-paginate-rest";
import { retry } from "@octokit/plugin-retry";
import { RequestError } from "@octokit/request-error";
import { array, is, object, string } from "valibot";

import { githubApiVersion } from "#metalbrain/planning/issues/api/constants";
import { resolveGithubToken } from "#metalbrain/planning/issues/api/operations/resolveGithubToken.ts";
import { describeLimitRefusal } from "#metalbrain/planning/issues/api/utils/describeLimitRefusal.ts";
import { isRepeatableRequest } from "#metalbrain/planning/issues/api/utils/isRepeatableRequest.ts";
import type { GithubClient } from "#metalbrain/planning/issues/api/types";

const limitedSchema = object({
  errors: array(object({ message: string() })),
});

const PluggedOctokit = Octokit.plugin(paginateRest, retry);

const clientErrorStatuses = Array.from({ length: 100 }, (_, index) => {
  return 400 + index;
});

/**
 * Creates the client sending GitHub's requests, each safe to repeat being sent
 * again on a network error or a 5xx answer.
 *
 * @throws {Error} one of GitHub's limits refuses a request, naming it and when it
 * lifts; never a `RequestError`, which callers read as an answer on the resource.
 */
export async function createGithubClient(): Promise<GithubClient> {
  const client = new PluggedOctokit({
    auth: await resolveGithubToken(),
    retry: {
      retries: 2,
      doNotRetry: clientErrorStatuses,
    },
  });

  client.hook.before("request", (options) => {
    options.headers["x-github-api-version"] = githubApiVersion;

    if (!isRepeatableRequest(options)) {
      options.request = { ...options.request, retries: 0 };
    }
  });

  client.hook.after("request", ({ data, headers }, { method, url }) => {
    if (url !== "/graphql" || !is(limitedSchema, data)) {
      return;
    }

    for (const { message } of data.errors) {
      const limit = describeLimitRefusal({ headers, message }, Date.now());

      if (limit !== undefined) {
        throw new Error(`GitHub refused ${method} ${url}: ${limit}`);
      }
    }
  });

  client.hook.error("request", (error, { method }) => {
    if (!(error instanceof RequestError)) {
      throw error;
    }

    const limit = describeLimitRefusal(
      { headers: error.response?.headers ?? {}, message: error.message },
      Date.now(),
    );

    if (limit !== undefined) {
      throw new Error(
        `GitHub refused ${method} ${error.request.url}: ${limit}`,
        { cause: error },
      );
    }

    throw new RequestError(
      `GitHub request ${method} ${error.request.url} failed with ${error.status}: ${error.message}`,
      error.status,
      { request: error.request, response: error.response },
    );
  });

  return client;
}
