import { createBriefHost } from "#metalbrain/commands/adapters/createBriefHost.ts";
import { createHostAnswers } from "#metalbrain/commands/adapters/createHostAnswers.ts";
import { measureHostGuards } from "#metalbrain/commands/operations/measureHostGuards.ts";
import { resolveHookDirectory, type AnyHookAnswer } from "#metalbrain/hooks";
import { createPlanningAnswers } from "#metalbrain/planning/adapters/createPlanningAnswers.ts";
import { createCoreAnswers } from "#metalbrain/runtimes/adapters/createCoreAnswers.ts";
import type { ProjectSource, SourceProvider } from "#metalbrain/commands/ports";
import type { HookGuards } from "#metalbrain/config";
import type { Directory } from "#types";

function loadOnce<Value>(
  load: (directory: Directory) => Promise<Value>,
): (directory: Directory) => Promise<Value> {
  const loaded = new Map<Directory, Promise<Value>>();

  return (directory) => {
    const value = loaded.get(directory) ?? load(directory);

    loaded.set(directory, value);

    return value;
  };
}

/**
 * Every answer to the events of a run, in the order they are asked, each project
 * read once. Without what the host states, its own always apply.
 */
export function createHookAnswers(
  loadProvider: () => Promise<Pick<SourceProvider, "load" | "loadGuards">>,
  {
    trapWords,
    lintedEndings,
  }: {
    readonly trapWords?: readonly string[];
    readonly lintedEndings?: readonly string[] | undefined;
  } = {},
): readonly AnyHookAnswer[] {
  const loadGuards = loadOnce<HookGuards>(async (directory) => {
    const provider = await loadProvider();

    return measureHostGuards(await provider.loadGuards(directory));
  });

  const loadProject = loadOnce<ProjectSource>(async (directory) => {
    const provider = await loadProvider();

    return provider.load(directory);
  });

  function loadSource(directory: Directory): Promise<ProjectSource> {
    return loadProject(resolveHookDirectory(directory));
  }

  const [commitGate, ...hostAnswers] = createHostAnswers({
    loadGuards,
    loadSource,
    lintedEndings,
  });

  const planningAnswers = createPlanningAnswers({
    async loadBriefHost(directory) {
      const source = await loadSource(directory);

      return createBriefHost(source, source.root);
    },
    async loadCitations(directory) {
      const [{ createCitationPolicy }, source] = await Promise.all([
        import("#metalbrain/commands/adapters/createCitationPolicy.ts"),
        loadSource(directory),
      ]);

      return createCitationPolicy(source);
    },
  });

  const [issueWrites] = planningAnswers;

  return [
    commitGate,
    ...hostAnswers,
    ...createCoreAnswers({
      patterns: [commitGate.when.pattern, issueWrites.when.pattern],
      words: trapWords,
      async listTraps(directory) {
        const { listBinaryTraps } = await loadGuards(directory);

        return (await listBinaryTraps?.()) ?? [];
      },
    }),
    ...planningAnswers,
  ];
}
