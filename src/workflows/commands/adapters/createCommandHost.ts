import type { Reporter } from "@auaust/extendo/reports";

import type { RecordKind } from "#tools/records/store";
import type { CommandHost, SourceProvider } from "#workflows/commands/ports";

/**
 * Metalbrain's answers to its commands, in the projects `provider` finds, one a
 * command names reporting through what `getReporter` answers.
 */
export function createCommandHost(
  provider: SourceProvider,
  getReporter: () => Reporter,
): CommandHost {
  async function loadRecordKinds(): Promise<readonly RecordKind[]> {
    const [{ loadRecordKinds: load }, source] = await Promise.all([
      import("#workflows/commands/operations/loadRecordKinds.ts"),
      provider.load(undefined, { validated: false }),
    ]);

    return load(source);
  }

  async function loadHelpKinds(): Promise<readonly RecordKind[]> {
    try {
      return await loadRecordKinds();
    } catch {
      const { recordKinds } = await import("#tools/records/kinds/constants");

      return recordKinds;
    }
  }

  return {
    async loadProject(directory) {
      const {
        createCommandProject,
      } = await import("#workflows/commands/adapters/createCommandProject.ts");

      return createCommandProject(
        directory === undefined
          ? await provider.load()
          : await provider.load(directory, {
              reporter: getReporter(),
            }),
      );
    },
    async loadHelpWordCaps() {
      try {
        const source = await provider.load(undefined, { validated: false });

        const { wordCaps } = await source.loadAgents();

        return wordCaps;
      } catch {
        const {
          defaultWordCapMode,
          defaultWordCaps,
        } = await import("#project/profile/constants");

        return { mode: defaultWordCapMode, ...defaultWordCaps };
      }
    },
    loadRecordKinds,
    loadHelpKinds,
    async findLogKind(name) {
      const { logKinds } = await import("#tools/records/logs/constants");

      const isNamed = (candidate: RecordKind) => candidate.name === name;

      const own = logKinds.find(isNamed);

      if (own !== undefined) {
        return own;
      }

      const kinds = await loadHelpKinds();

      const kind = kinds.find(isNamed);

      if (kind === undefined) {
        throw new Error(`No log "${name}"`);
      }

      return kind;
    },
  };
}
