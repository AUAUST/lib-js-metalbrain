import { looseObject, optional } from "valibot";

import {
  declareObject,
  type Declaration,
  type Finding,
} from "@auaust/nexus/options";
import { isFunction, isPlainObject, isString } from "@auaust/toolkit";
import { partition } from "@auaust/toolkit/array";
import { cacheAsync, once } from "@auaust/toolkit/function";
import { fromEntries, keys } from "@auaust/toolkit/object";

import { validate } from "#foundation/validation";
import { hostSchema } from "#metalbrain/config/config/schemas/hostSchema.ts";
import { readOwnPackage } from "#metalbrain/config/operations/readOwnPackage.ts";
import { readStatedOptions } from "#metalbrain/config/operations/readStatedOptions.ts";
import { createUnknownWarning } from "#metalbrain/config/utils/createUnknownWarning.ts";
import { listOptionNames } from "#metalbrain/config/utils/listOptionNames.ts";
import type { MetalbrainConfig } from "#metalbrain/config/apis";
import type { Directory, File } from "#types";

const inputSchema = optional(looseObject({}), {});

/**
 * The `host` key alone, as the hooks reading it on every shell command must not
 * load what the other keys take.
 */
const hostKeySchema = declareObject(
  {
    host: hostSchema,
  },
  {
    optional: true,
  },
);

const hostNames = listOptionNames(hostKeySchema.entries, ["host"]);

/** @effectful */
async function loadSchema() {
  const {
    metalbrainSchema,
  } = await import("#metalbrain/config/config/schemas/metalbrainSchema.ts");

  return metalbrainSchema;
}

/**
 * Creates the config `file` exports as `input`.
 *
 * @throws {Error} `input` is no object.
 * @confined
 */
export function createMetalbrainConfig({
  root,
  file,
  input,
}: {
  readonly root: Directory;
  readonly file: File;
  readonly input: unknown;
}): MetalbrainConfig {
  const stated: Readonly<
    Record<string, unknown>
  > = validate(inputSchema, input, file);

  /** @effectful */
  async function computeValue(name: string): Promise<unknown> {
    const value = stated[name];

    return !hostNames.includes(name) && isFunction(value)
      ? await value()
      : value;
  }

  const readValue = cacheAsync(computeValue);

  /** @effectful */
  async function readValues(names: readonly string[]) {
    const values = await Promise.all(
      names
        .filter((name) => name in stated)
        .map(async (name) => {
          return [name, await readValue(name)] as const;
        }),
    );

    return fromEntries(values);
  }

  const findings = new Map<string, Finding>();

  function report(finding: Finding) {
    findings.set(finding.key, finding);
  }

  const host = hostNames
    .map((name) => stated[name])
    .find((value) => value !== undefined);

  function reportUnknown(option: readonly string[]) {
    const owner = isPlainObject(host) ? host["package"] : undefined;

    report(
      createUnknownWarning({
        source: file,
        option,
        host: isString(owner) ? owner : undefined,
      }),
    );
  }

  /**
   * What `declaration` makes of the values the file states under `names`.
   *
   * @effectful
   */
  async function read<Input, Output, Context>(
    declaration: Declaration<Input, Output, Context>,
    names: readonly string[],
  ) {
    const [
      owner,
      value,
    ] = await Promise.all([readOwnPackage(), readValues(names)]);

    return readStatedOptions(declaration, {
      owner,
      file,
      value,
      report,
      ...(host !== undefined && { reportUnknown }),
    });
  }

  /** @effectful */
  async function resolve(names: readonly string[]) {
    const schema = await loadSchema();

    const reading = await read(schema, listOptionNames(schema.entries, names));

    return reading.resolve({ repository: undefined });
  }

  /** @effectful */
  async function validateOptions() {
    const schema = await loadSchema();

    const optionNames = listOptionNames(schema.entries, keys(schema.entries));

    const [known, unknown] = partition(keys(stated), (name) => {
      return host === undefined || optionNames.includes(name);
    });

    for (const name of unknown) {
      reportUnknown([name]);
    }

    await read(schema, known);

    await Promise.all([loadAgents(), loadGithub(), loadExtensions()]);
  }

  /** @effectful */
  const loadAgents = once(async () => {
    const { entries } = await loadSchema();

    const names = keys(entries).filter((name) => {
      return !["github", "extensions", "host"].includes(name);
    });

    const {
      github: _github,
      extensions: _extensions,
      host: _host,
      ...agents
    } = await resolve(names);

    return agents;
  });

  /** @effectful */
  const loadGithub = once(async () => {
    const [
      { github },
      { resolveLabels },
    ] = await Promise.all([resolve(["github"]), import("#metalbrain/github")]);

    return { ...github, labels: resolveLabels(github.labels) };
  });

  /** @effectful */
  const loadExtensions = once(async () => {
    const { extensions } = await resolve(["extensions"]);

    return extensions;
  });

  /** @effectful */
  async function loadHost() {
    const reading = await read(hostKeySchema, hostNames);

    return reading.resolve({}).host;
  }

  return {
    root,
    file,
    validate: validateOptions,
    findings() {
      return [...findings.values()];
    },
    loadAgents,
    loadGithub,
    loadExtensions,
    loadHost,
  };
}
