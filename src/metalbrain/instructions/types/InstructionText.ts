import type { InstructionDocument } from "#metalbrain/instructions/form";
import type { PublishedDocument } from "#metalbrain/instructions/types/PublishedDocument.ts";
import type { File } from "#types";

/**
 * What an instruction file is rendered from: a Markdown file written with markers,
 * or a document a package defines.
 */
export type InstructionText =
  | { readonly source: File }
  | {
      readonly document: InstructionDocument;
      readonly package: string;
      /**
       * Every document the project's packages publish, which it may name.
       */
      readonly published: readonly PublishedDocument[];
    };
