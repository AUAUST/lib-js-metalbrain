import { values } from "@auaust/toolkit/object";

import type { RegisteredRepositories } from "#metalbrain/commands/types";

/**
 * The visibility `configured` states of each repository, by its lowercase
 * `owner/repo`; one registered twice is private when either entry says so.
 */
export function listVisibilities(
  configured: RegisteredRepositories,
): ReadonlyMap<string, "private" | "public"> {
  const visibilities = new Map<string, "private" | "public">();

  for (const registered of values(configured)) {
    if (registered === false) {
      continue;
    }

    const repository = registered.repository.toLowerCase();

    if (visibilities.get(repository) !== "private") {
      visibilities.set(repository, registered.visibility);
    }
  }

  return visibilities;
}
