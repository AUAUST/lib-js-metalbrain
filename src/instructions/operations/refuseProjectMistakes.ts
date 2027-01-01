import { isPlainObject, isString } from "@auaust/toolkit";
import { values } from "@auaust/toolkit/object";

import { projectOwner } from "#instructions/constants";
import { findDefinitionViolations, listOverruns } from "#instructions/form";
import { createDefinitionHost } from "#instructions/operations/createDefinitionHost.ts";
import { isInstruction } from "#instructions/utils/isInstruction.ts";
import type { collectContributors } from "#instructions/operations/collectContributors.ts";

function listNamedPackages(value: unknown): readonly string[] {
  if (Array.isArray(value)) {
    return value.flatMap(listNamedPackages);
  }

  if (!isPlainObject(value)) {
    return [];
  }

  const { package: named } = value;

  return [
    ...(isString(named) ? [named] : []),
    ...values(value).flatMap(listNamedPackages),
  ];
}

/**
 * Refuses the project's own entries of `registry` that a package's check would,
 * metalbrain's texts shipped at `ownRoot`. One naming what a listed package has
 * left out unread is no mistake of the project.
 *
 * @throws {Error} Naming each mistaken entry.
 */
export async function refuseProjectMistakes(
  registry: Awaited<ReturnType<typeof collectContributors>>,
  { source, ownRoot }: { readonly source: string; readonly ownRoot: URL },
): Promise<void> {
  const host = createDefinitionHost(registry, ownRoot);

  const unread = new Set(registry.unread.map(({ package: name }) => name));

  const mistakes: string[] = [];

  for (const { entry, extension } of registry.registered(
    "agents.instructions",
  )) {
    if (
      extension.name !== projectOwner ||
      !isInstruction(entry) ||
      "former" in entry
    ) {
      continue;
    }

    mistakes.push(...listOverruns(entry));

    const mayMissUnread = (
      (unread.size > 0 && "readers" in entry) ||
      listNamedPackages(entry).some((name) => unread.has(name))
    );

    if (mayMissUnread) {
      continue;
    }

    for (const violation of await findDefinitionViolations(
      entry,
      projectOwner,
      host,
    )) {
      mistakes.push(`${entry.kind} "${entry.name}": ${violation}`);
    }
  }

  if (mistakes.length > 0) {
    throw new Error(
      `${source}: \`instructions\` holds mistakes:\n${mistakes.join("\n")}`,
    );
  }
}
