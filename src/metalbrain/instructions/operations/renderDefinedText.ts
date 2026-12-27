import { renderDocument } from "#metalbrain/instructions/form";
import { createDocumentHost } from "#metalbrain/instructions/operations/createDocumentHost.ts";
import type {
  InstructionText,
  SkillRendering,
} from "#metalbrain/instructions/types";

/**
 * Renders a document a package defines from the `project` it installs in, for a
 * reader in the directory of `skill`.
 *
 * @throws {Error} Its slots cannot be filled.
 */
export function renderDefinedText(
  text: Extract<InstructionText, { readonly package: string }>,
  project: Parameters<typeof createDocumentHost>[0],
  skill?: SkillRendering,
): Promise<string> {
  return renderDocument(
    text.document,
    text.package,
    createDocumentHost(project, { published: text.published, skill }),
  );
}
