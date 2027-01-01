import { listGuides } from "#workflows/commands/operations/listGuides.ts";
import type { ProjectSource } from "#workflows/commands/ports";
import type { Guide } from "#workflows/commands/types";

/**
 * The guide `name` reaching `source`'s project.
 *
 * @throws {Error} None has that name, naming those that exist.
 */
export async function findGuide(
  source: ProjectSource,
  name: string,
): Promise<Guide> {
  const guides = await listGuides(source);

  const guide = guides.find((candidate) => candidate.name === name);

  if (guide === undefined) {
    const known = guides.map((candidate) => candidate.name).join(", ");

    throw new Error(
      `No guide "${name}" reaches this project, which has ${known === "" ? "none" : known}`,
    );
  }

  return guide;
}
