import type { CommandProject, ProjectSource } from "#workflows/commands/ports";

/**
 * What metalbrain's commands read of the guides reaching `source`'s project.
 */
export function createGuideReader(
  source: ProjectSource,
): Pick<CommandProject, "findGuide" | "listGuides"> {
  return {
    async listGuides() {
      const {
        listGuides,
      } = await import("#workflows/commands/operations/listGuides.ts");

      return listGuides(source);
    },
    async findGuide(name) {
      const {
        findGuide,
      } = await import("#workflows/commands/operations/findGuide.ts");

      return findGuide(source, name);
    },
  };
}
