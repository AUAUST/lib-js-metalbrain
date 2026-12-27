import { readFile } from "node:fs/promises";
import { basename } from "node:path";

import { string } from "valibot";

import { closedObjectSchema } from "@auaust/nexus/options";

import { validate } from "#foundation/validation";
import { instructionDirectories } from "#metalbrain/instructions/constants";
import { listTextFiles } from "#metalbrain/instructions/operations/listTextFiles.ts";
import { parseInstruction } from "#metalbrain/instructions/operations/parseInstruction.ts";
import { getInstructionPath } from "#metalbrain/instructions/utils/getInstructionPath.ts";
import type { InstructionEntry } from "#metalbrain/instructions/ports";
import type { File } from "#types";

const frontmatterSchema = closedObjectSchema({
  title: string(),
  description: string(),
});

/**
 * What the registry answers of an entry written with markers in the text
 * `found`, nothing without one.
 */
export function readMarkdownText(
  entry: InstructionEntry,
  found: { readonly file: File; readonly specifier: string } | undefined,
  origin: URL,
) {
  if (found === undefined) {
    return;
  }

  const { file: source, specifier } = found;

  return {
    source,
    reference: specifier,
    texts: [getInstructionPath(entry)],
    text: { source },
    documentReadings: undefined,
    async describe() {
      const {
        metadata,
      } = parseInstruction(await readFile(source, "utf-8"), source);

      return validate(frontmatterSchema, metadata, `${source} frontmatter`);
    },
    async listSupporting() {
      if (entry.kind !== "skill") {
        return [];
      }

      const files = await listTextFiles(origin, instructionDirectories.skill, {
        within: entry.name,
      });

      return files.map(({ file, specifier }) => {
        return {
          name: basename(file),
          source: file,
          reference: specifier,
          text: { source: file },
        };
      });
    },
  };
}
