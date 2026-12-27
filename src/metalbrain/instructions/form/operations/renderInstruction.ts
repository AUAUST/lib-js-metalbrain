import { isString } from "@auaust/toolkit";

import { renderDocument } from "#metalbrain/instructions/form/operations/renderDocument.ts";
import { readStatedFact } from "#metalbrain/instructions/form/utils/readStatedFact.ts";
import type { DocumentHost } from "#metalbrain/instructions/form/ports";
import type { InstructionDefinition } from "#metalbrain/instructions/form/types";

function readPaths(
  definition: InstructionDefinition,
  host: DocumentHost,
): readonly string[] | undefined {
  if (definition.kind !== "rule") {
    return;
  }

  return definition.paths?.flatMap((path) => {
    return isString(path) ? path : (readStatedFact(path, host) ?? []);
  });
}

function getFrontmatter(
  definition: InstructionDefinition,
  paths: readonly string[] | undefined,
) {
  switch (definition.kind) {
    case "section": {
      return;
    }
    case "rule": {
      return paths && { paths };
    }
    case "skill":
    case "agent": {
      return { name: definition.name, description: definition.description };
    }
  }
}

/**
 * The body an instruction defined in `owner` installs and the frontmatter its
 * definition states, before what a runtime adds; nothing for a rule whose
 * `paths` resolve to none.
 *
 * @throws {Error} Its body or a fact of its `paths` cannot be rendered.
 */
export async function renderInstruction(
  definition: InstructionDefinition,
  owner: string,
  host: DocumentHost,
): Promise<
  | {
      readonly frontmatter: Readonly<Record<string, unknown>> | undefined;
      readonly body: string;
    }
  | undefined
> {
  const paths = readPaths(definition, host);

  if (paths?.length === 0) {
    return;
  }

  return {
    frontmatter: getFrontmatter(definition, paths),
    body: await renderDocument(definition.body, owner, host),
  };
}
