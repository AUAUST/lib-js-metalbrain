import { createGithubClient, fetchGithubSnapshot } from "#tools/github";
import type { CommandHost } from "#workflows/commands";

export default async function (host: CommandHost): Promise<void> {
  const project = await host.loadProject();

  await fetchGithubSnapshot(
    await project.loadPlanning(),
    await createGithubClient(),
  );

  await project.settle();
}
