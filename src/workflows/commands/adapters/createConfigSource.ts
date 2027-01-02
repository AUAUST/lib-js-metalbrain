import { relative } from "node:path";
import { fileURLToPath } from "node:url";

import { deduplicate, map } from "@auaust/toolkit/array";
import { once } from "@auaust/toolkit/function";
import type { Reporter } from "@auaust/extendo/reports";

import { claudeAgentRuntime } from "#harnesses/claude";
import {
  collectContributors,
  createProjectContributor,
  getPackageName,
  listContributedInstructions,
  listContributingPackages,
  listDeclaredFacts,
  listPublishedDocuments,
  refuseProjectMistakes,
  resolveFacts,
} from "#instructions";
import {
  createStagingFilesystem,
  formatSyncResult,
  type StagingFilesystem,
} from "#project/changes";
import { selectPreferredAgents, type AgentRuntime } from "#runtimes";
import { repositoryReader } from "#tools/github";
import {
  githubFeature,
  ownAgents,
  ownLocalFiles,
  planningFeature,
} from "#workflows/commands/constants";
import { createOwnContributors } from "#workflows/commands/operations/createOwnContributors.ts";
import { isProjectFile } from "#workflows/commands/operations/isProjectFile.ts";
import { readTextPackage } from "#workflows/commands/operations/readTextPackage.ts";
import { listVisibilities } from "#workflows/commands/utils/listVisibilities.ts";
import { registerRepositories } from "#workflows/commands/utils/registerRepositories.ts";
import type { ProjectSource } from "#workflows/commands/ports";
import type { SourceAgents, SourceOption } from "#workflows/commands/types";
import type { HostFunctions, MetalbrainConfig } from "#workflows/config";

const runtimes = {
  claude: claudeAgentRuntime,
} as const satisfies Record<(typeof ownAgents)[number]["name"], AgentRuntime>;

/**
 * The project metalbrain's own `config` states, its writes staged until settled
 * in `filesystem`, `host` holding the answers its file gives.
 */
export async function createConfigSource(
  config: MetalbrainConfig,
  {
    host: given,
    reporter,
    filesystem = createStagingFilesystem(config.root),
  }: {
    readonly host: HostFunctions;
    readonly reporter: Reporter;
    readonly filesystem?: StagingFilesystem;
  },
): Promise<ProjectSource> {
  const {
    findGateBypass: _findGateBypass,
    listBinaryTraps,
    checkStop: _checkStop,
    describeOption: describeHostOption,
    ...host
  } = given;

  const { root, file: configFile } = config;

  const textPackage = await readTextPackage();

  async function formatWrites() {
    if (host.format === undefined) {
      return;
    }

    for (const { file } of filesystem.changes()) {
      const content = await filesystem.read(file);

      if (content !== undefined) {
        await filesystem.write(file, await host.format(content, file));
      }
    }
  }

  /**
   * Planning, the packages the config lists, with what it takes of each, and the
   * instructions it states.
   */
  const loadContributors = once(async () => {
    const [{ planning }, listed, { instructions }] = await Promise.all([
      config.loadGithub(),
      config.loadExtensions(),
      config.loadAgents(),
    ]);

    const registry = await collectContributors(
      createOwnContributors(textPackage, { planning }),
      {
        root,
        source: configFile,
        listed,
        project: (
          instructions &&
          (await createProjectContributor(instructions, {
            root,
            source: configFile,
          }))
        ),
        locateExport: host.locateExport,
      },
    );

    await refuseProjectMistakes(registry, {
      source: configFile,
      ownRoot: textPackage.root,
    });

    return registry;
  });

  /**
   * The facts packages declare, as the config states them.
   */
  const loadFacts = once(async () => {
    const [
      { facts },
      registry,
    ] = await Promise.all([config.loadAgents(), loadContributors()]);

    const { extensions, unread } = registry;

    return resolveFacts(facts, {
      source: configFile,
      declared: listDeclaredFacts(registry),
      extensions,
      unread,
    });
  });

  async function listPackages() {
    const { extensions } = await loadContributors();

    return extensions.filter(({ name }) => {
      return name !== planningFeature && name !== githubFeature;
    });
  }

  async function loadRuleGenerators() {
    const registry = await loadContributors();

    const contributions = await registry.contributions(
      "agents.rules",
      undefined,
    );

    return Promise.all(
      contributions.map(async ({ entry, extension }) => {
        const manifest = fileURLToPath(
          new URL("package.json", extension.root ?? textPackage.root),
        );

        return {
          generator: entry,
          contributor: (await isProjectFile(root, manifest))
            ? undefined
            : getPackageName(extension),
        };
      }),
    );
  }

  async function loadSites() {
    const registry = await loadContributors();

    const contributions = await registry.contributions(
      "agents.sites",
      undefined,
    );

    return deduplicate(contributions.flatMap(({ entry }) => entry.hosts));
  }

  async function loadContributedLogs() {
    const registry = await loadContributors();

    const contributions = await registry.contributions(
      "agents.logs",
      undefined,
    );

    return map(contributions, ({ entry, extension }) => {
      return { declaration: entry, contributor: getPackageName(extension) };
    });
  }

  function describeOption(name: SourceOption): string {
    return (
      describeHostOption?.(name) ??
      `\`${name}\` in \`${relative(root, configFile)}\``
    );
  }

  async function loadAgents(): Promise<SourceAgents> {
    const agents = await config.loadAgents();

    return {
      ...agents,
      localFiles: agents.localFiles ?? ownLocalFiles,
      preferred: (
        agents.preferred &&
        selectPreferredAgents(agents.preferred, {
          runtimes: map(ownAgents, ({ name }) => name),
          option: describeOption("preferred"),
        })
      ),
    };
  }

  async function loadGithub() {
    const { repositories, ...github } = await config.loadGithub();

    return {
      ...github,
      visibilities: listVisibilities(repositories),
      repositories: once(async () => {
        return registerRepositories(
          github.repository ?? (await repositoryReader.readRepository(root)),
          repositories,
        );
      }),
    };
  }

  return {
    root,
    filesystem,
    reporter,
    syncCommand: "metalbrain sync",
    textPackage,
    formatWrites,
    async flushWrites() {
      await filesystem.flush();
    },
    async settleWrites() {
      await formatWrites();

      for (const result of await filesystem.flush()) {
        reporter.log(formatSyncResult(result));
      }
    },
    async checkWrites() {
      await formatWrites();

      const outdated = filesystem.discard();

      for (const { file } of outdated) {
        reporter.log(formatSyncResult({ file, status: "outdated" }));
      }

      return outdated.length > 0;
    },
    describeOption,
    loadAgents,
    loadGithub,
    async loadCodeFiles() {
      const { codeFiles } = await config.loadAgents();

      return codeFiles;
    },
    async loadContributions() {
      const registry = await loadContributors();

      const packages = await listPackages();

      const { facts } = await loadFacts();

      return {
        packages: listContributingPackages(packages),
        instructions: await listContributedInstructions(registry, {
          scope: undefined,
          ownRoot: textPackage.root,
        }),
        documents: listPublishedDocuments(registry),
        facts,
        unread: registry.unread,
      };
    },
    async loadFindings() {
      const [
        contributors,
        facts,
      ] = await Promise.all([loadContributors(), loadFacts()]);

      return [
        ...config.findings(),
        ...contributors.findings,
        ...facts.findings,
      ];
    },
    loadRuntimes() {
      return Promise.resolve(map(ownAgents, ({ name }) => runtimes[name]));
    },
    async loadTrapWords() {
      const traps = (await listBinaryTraps?.()) ?? [];

      return [...new Set(traps.flatMap(({ words }) => words))].toSorted();
    },
    loadRuleGenerators,
    loadSites,
    loadContributedLogs,
    host,
  };
}
