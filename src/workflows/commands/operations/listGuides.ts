import { loadFragmentRenderer } from "#workflows/commands/operations/loadFragmentRenderer.ts";
import { loadInstructionRegistry } from "#workflows/commands/operations/loadInstructionRegistry.ts";
import type { ProjectSource } from "#workflows/commands/ports";
import type { Guide } from "#workflows/commands/types";

/**
 * The guides reaching `source`'s project, by name.
 */
export async function listGuides(
  source: ProjectSource,
): Promise<readonly Guide[]> {
  const [instructions, renderer] = await Promise.all([
    loadInstructionRegistry(source),
    loadFragmentRenderer(source),
  ]);

  const guides = await Promise.all(
    instructions
      .filter(({ entry, active }) => {
        return active && entry.kind === "guide";
      })
      .map(async ({ entry, text, describe }) => {
        return {
          name: entry.name,
          ...(await describe()),
          render: () => renderer.renderText(text),
        };
      }),
  );

  return guides.toSorted((a, b) => a.name.localeCompare(b.name));
}
