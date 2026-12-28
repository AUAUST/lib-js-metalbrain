import { resolve } from "node:path";

import { map } from "@auaust/toolkit/array";

import { loadHostedSource } from "#metalbrain/commands";
import { ownAgents } from "#metalbrain/commands/constants";
import { createHostedFilesystem } from "#metalbrain/hosting/adapters/createHostedFilesystem.ts";
import { createHostedReporter } from "#metalbrain/hosting/adapters/createHostedReporter.ts";
import { openedProjects } from "#metalbrain/hosting/services/openedProjects.ts";
import { selectPreferredAgents } from "#metalbrain/runtimes";
import type { HostFilesystem, HostReporter } from "#metalbrain/hosting/ports";
import type { HostedProject } from "#metalbrain/hosting/types";

/**
 * The project metalbrain's configuration at `root` states, to pass to the
 * other functions, or `undefined` when `root` itself holds none. It keeps the
 * configuration read then, over the files as staged at each call: open the
 * project again once its configuration changes.
 *
 * @throws {Error} The configuration, or a package it lists, is invalid, or
 * metalbrain has no runtime for an agent of `preferred`.
 */
export async function openProject(
  root: string,
  {
    reporter,
    filesystem,
    preferred,
  }: {
    /**
     * Receives what `reportProject` and a sync tell.
     */
    readonly reporter: HostReporter;
    /**
     * Holds the files the host has staged, and those metalbrain stages.
     */
    readonly filesystem: HostFilesystem;
    /**
     * The agents to work for where the configuration names none.
     */
    readonly preferred?: readonly string[] | undefined;
  },
): Promise<HostedProject | undefined> {
  const source = await loadHostedSource(resolve(root), {
    reporter: createHostedReporter(reporter),
    filesystem: createHostedFilesystem(filesystem),
  });

  if (source === undefined) {
    return;
  }

  const chosen = (
    preferred &&
    selectPreferredAgents(preferred, {
      runtimes: map(ownAgents, ({ name }) => name),
      option: "`preferred` of `openProject`",
    })
  );

  return openedProjects.open({
    ...source,
    async loadAgents() {
      const agents = await source.loadAgents();

      return { ...agents, preferred: agents.preferred ?? chosen };
    },
  });
}
