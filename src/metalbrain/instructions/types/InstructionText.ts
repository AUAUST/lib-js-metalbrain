import type { InstructionDocument } from "#metalbrain/instructions/form";
import type { File } from "#types";

/**
 * What an instruction file is rendered from: a Markdown file written with markers,
 * or a document a package defines.
 */
export type InstructionText =
  | { readonly source: File }
  | { readonly document: InstructionDocument; readonly package: string };
