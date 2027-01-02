import { cacheAsync } from "@auaust/toolkit/function";
import type { Reporter } from "@auaust/extendo/reports";

import type { Directory, File } from "#types";
import type { ProjectSource, SourceProvider } from "#workflows/commands/ports";
import type { MetalbrainConfig } from "#workflows/config";

async function measurePart<Result>(
  part: "config" | "host",
  run: () => Promise<Result>,
): Promise<Result> {
  const { measureHookPart } = await import("#hooks");

  return measureHookPart(part, run);
}

/**
 * Finds the projects metalbrain's own config states, each reporting through what
 * `getReporter` answers, and leaves a directory without one to the provider
 * `loadFallback` answers.
 */
export function createConfigProvider({
  loadFallback,
  getReporter,
}: {
  /**
   * Loads what finds a project without metalbrain's own config, given the
   * directory searched from.
   */
  loadFallback(directory: Directory): Promise<SourceProvider>;
  /**
   * Where the projects found report, unless a caller names another place.
   */
  getReporter(): Reporter;
}): SourceProvider {
  function loadFallbackProvider(directory: Directory): Promise<SourceProvider> {
    return measurePart("host", () => loadFallback(directory));
  }

  const configs = new Map<File, MetalbrainConfig>();

  async function findConfig(
    directory: Directory,
  ): Promise<MetalbrainConfig | undefined> {
    const loaded = await measurePart("config", async () => {
      const { loadConfig } = await import("#workflows/config");

      return loadConfig(directory);
    });

    if (loaded === undefined) {
      return;
    }

    const config = configs.get(loaded.file) ?? loaded;

    configs.set(loaded.file, config);

    return config;
  }

  async function buildSource(
    config: MetalbrainConfig,
    reporter = getReporter(),
  ): Promise<ProjectSource> {
    const {
      createCheckedSource,
    } = await import("#workflows/commands/adapters/createCheckedSource.ts");

    return createCheckedSource(config, { reporter });
  }

  const loadSource = cacheAsync((config: MetalbrainConfig) => {
    return measurePart("config", () => buildSource(config));
  });

  /**
   * The source of a config left unchecked but for its host's answers, which its
   * listed packages load through.
   */
  async function loadUnchecked(
    config: MetalbrainConfig,
  ): Promise<ProjectSource> {
    const {
      createConfigSource,
    } = await import("#workflows/commands/adapters/createConfigSource.ts");

    return createConfigSource(config, {
      host: await config.loadHost(),
      reporter: getReporter(),
    });
  }

  return {
    async load(directory, options = {}) {
      const start = directory ?? process.cwd();

      const config = await findConfig(start);

      if (config === undefined) {
        const fallback = await loadFallbackProvider(start);

        return measurePart("config", () => {
          return fallback.load(directory, options);
        });
      }

      const { validated = true, reporter } = options;

      const source = await (validated
        ? loadSource(config)
        : loadUnchecked(config));

      return reporter === undefined || reporter === source.reporter
        ? source
        : buildSource(config, reporter);
    },
    async loadGuards(directory) {
      const { resolveHookDirectory } = await import("#hooks");

      const config = await findConfig(resolveHookDirectory(directory));

      if (config !== undefined) {
        return measurePart("config", () => config.loadHost());
      }

      const fallback = await loadFallbackProvider(directory);

      return measurePart("config", () => fallback.loadGuards(directory));
    },
    async readRepository(root) {
      const config = await findConfig(root);

      if (config?.root === root) {
        const { repository } = await config.loadGithub();

        return repository;
      }

      if (config !== undefined) {
        return;
      }

      const fallback = await loadFallbackProvider(root);

      return fallback.readRepository(root);
    },
  };
}
