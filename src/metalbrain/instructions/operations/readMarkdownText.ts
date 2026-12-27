import { readFile } from "node:fs/promises";
import { basename } from "node:path";

import { string } from "valibot";

import { closedObjectSchema } from "@auaust/nexus/options";

import { validate } from "#foundation/validation";
import { instructionDirectories } from "#metalbrain/instructions/constants";
import { listTextFiles } from "#metalbrain/instructions/operations/listTextFiles.ts";
import { parseInstruction } from "#metalbrain/instructions/operations/parseInstruction.ts";
import type { InstructionEntry } from "#metalbrain/instructions/ports";
import type { File } from "#types";

const frontmatterSchema = closedObjectSchema({
  title: string(),
  description: string(),
});

/**
 * What the registry answers of an entry written with markers in `source`.
 */
export function readMarkdownText(
  entry: InstructionEntry,
  source: File,
  origin: URL,
) {
  return {
    text: { source },
    documentReadings: undefined,
    async describe() {
      const {
        metadata,
      } = parseInstruction(await readFile(source, "utf-8"), source);

      return validate(frontmatterSchema, metadata, `${source} frontmatter`);
    },
    async listSupporting() {
      const files = await listTextFiles(
        origin,
        instructionDirectories[entry.kind],
        { within: entry.name },
      );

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
