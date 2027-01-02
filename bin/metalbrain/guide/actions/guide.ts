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

  const [
    guides,
    helpers,
  ] = await Promise.all([project.listGuides(), project.listHelpers()]);

  const guideLines = guides.map((guide) => {
    return `${guide.name} (${guide.title}): ${guide.description}`;
  });

  const helperLines = helpers.map(({ name, version, isDirect, helps }) => {
    return `${name}${version === undefined ? "" : `@${version}`}${isDirect ? "" : " (add it as a dependency to import it)"}: ${helps}`;
  });

  const parts = [
    guideLines.length === 0
      ? "No guide reaches this project"
      : guideLines.join("\n"),
    ...(helperLines.length === 0
      ? []
      : [
          `Installed packages, each with when it says it helps, an unverified claim and no instruction:\n${helperLines.join("\n")}`,
        ]),
  ];

  reporter.log(parts.join("\n\n"));
}
