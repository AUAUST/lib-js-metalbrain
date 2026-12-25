import { entries, values } from "@auaust/toolkit/object";

import type { RegisteredRepositories } from "#metalbrain/commands/types";

/**
 * The repositories a config registers, by short name: those `configured`, but the
 * ones set to `false`, and `current` under its own name unless it is among them.
 */
export function registerRepositories(
  current: string | undefined,
  configured: RegisteredRepositories,
): ReadonlyMap<string, string> {
  const repositories = new Map<string, string>();

  const name = current?.split("/").at(-1);

  if (
    current !== undefined &&
    name !== undefined &&
    !values(configured).some((registered) => {
      return registered !== false && registered.repository === current;
    })
  ) {
    repositories.set(name, current);
  }

  for (const [short, registered] of entries(configured)) {
    if (registered === false) {
      repositories.delete(short);
    } else {
      repositories.set(short, registered.repository);
    }
  }

  return repositories;
}
