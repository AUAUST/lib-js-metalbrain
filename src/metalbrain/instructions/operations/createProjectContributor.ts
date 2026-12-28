import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

import { isPlainObject } from "@auaust/toolkit";

import { projectOwner } from "#metalbrain/instructions/constants";
import {
  instructionContribution,
  instructionVersion,
} from "#metalbrain/instructions/slots/constants";
import type {
  Contributor,
  InstructionContribution,
  ProjectInstructions,
} from "#metalbrain/instructions/types";
import type { Directory } from "#types";

async function listMalformed(
  entry: InstructionContribution,
): Promise<readonly string[]> {
  const {
    issues = [],
  } = await instructionContribution["~standard"].validate(entry);

  return issues.map(({ message, path = [] }) => {
    const place = path.map((part) => {
      return String(isPlainObject(part) ? part["key"] : part);
    });

    return `\`${place.join(".")}\`: ${message}`;
  });
}

/**
 * The project at `root` as the contributor of the instructions its config
 * `source` states.
 *
 * @throws {Error} Their directory is missing or a package's own, or an entry is
 * malformed, or a document or a fact, which only packages publish.
 */
export async function createProjectContributor(
  { texts, version, entries }: ProjectInstructions,
  { root, source }: { readonly root: Directory; readonly source: string },
): Promise<Contributor> {
  const origin = pathToFileURL(`${resolve(root, texts)}/`);

  if (!existsSync(origin)) {
    throw new Error(
      `${source}: \`instructions.texts\` names ${texts}, which does not exist`,
    );
  }

  if (existsSync(new URL("package.json", origin))) {
    throw new Error(
      `${source}: \`instructions.texts\` names ${texts}, which holds a package: give the texts a directory of their own`,
    );
  }

  for (const entry of entries as readonly InstructionContribution[]) {
    const { kind, name } = entry;

    if (kind === "document" || kind === "fact") {
      throw new Error(
        `${source}: \`instructions\` states the ${kind} "${name}", which only a package publishes for others`,
      );
    }

    // @debt an entry in a former version is refused by nexus alone, which names it by its position
    const reasons = version === instructionVersion
      ? await listMalformed(entry)
      : [];

    if (reasons.length > 0) {
      throw new Error(
        `${source}: \`instructions\`, ${kind} "${name}": ${reasons.join("; ")}`,
      );
    }
  }

  return {
    name: projectOwner,
    root: origin,
    contributes: {
      "agents.instructions": { version, entries },
    },
  } as Contributor;
}
