import { getRunContext } from "@auaust/extendo";

import type { CommandHost } from "#workflows/commands";

export default async function (
  host: CommandHost,
  name?: string,
): Promise<void> {
  const { reporter } = getRunContext();

  const project = await host.loadProject();

  if (name !== undefined) {
    const guide = await project.findGuide(name);

    return void reporter.log(`# ${guide.title}\n\n${await guide.render()}`);
  }

  const guides = await project.listGuides();

  reporter.log(
    guides.length === 0
      ? "No guide reaches this project"
      : guides
          .map((guide) => {
            return `${guide.name} (${guide.title}): ${guide.description}`;
          })
          .join("\n"),
  );
}
