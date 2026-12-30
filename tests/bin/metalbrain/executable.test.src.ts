import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { object, parse, string } from "valibot";
import { expect, test } from "vitest";

import { addIfAbsent } from "@auaust/toolkit/setlike";

import { binaryTimeout } from "#tests/helpers/binaryTimeout.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { getExecutable } from "#tests/helpers/getExecutable.ts";

const hookCores = ["#hooks", "#harnesses/claude/hooks"];

const followedAliases = [
  "#bin/metalbrain",
  ...hookCores,
  "#runtimes/constants",
];

const followedLoads = ["#bin/metalbrain/hook"];

const allowedPrefixes = ["node:", "@auaust/extendo", "#foundation/filesystem"];

const runtimeImport = /^(?:import|export)\s+(?!type\b)[^;]*?\bfrom\s+"(?<specifier>[^"]+)"|\bimport\("(?<loaded>[^"]+)"\)/gmv;

const outputSchema = object({
  systemMessage: string(),
});

function resolveSource(specifier: string): string {
  return fileURLToPath(import.meta.resolve(specifier));
}

function isWithin(specifier: string, alias: string): boolean {
  return (
    specifier === alias ||
    specifier.startsWith(alias.endsWith(":") ? alias : `${alias}/`)
  );
}

function isFollowed({ specifier, loaded }: Record<string, string | undefined>) {
  return (
    specifier !== undefined ||
    loaded === "#bin/metalbrain" ||
    followedLoads.some((alias) => {
      return loaded !== undefined && isWithin(loaded, alias);
    })
  );
}

function listRuntimeImports(file: string): string[] {
  return [...readFileSync(file, "utf-8").matchAll(runtimeImport)]
    .map(({ groups = {} }) => groups)
    .filter(isFollowed)
    .map(({ specifier, loaded }) => {
      return specifier ?? loaded ?? "";
    });
}

function runHook(cwd: string, event: string, input: string) {
  return spawnSync(
    process.execPath,
    [getExecutable("metalbrain"), "hook", "claude", event],
    {
      cwd,
      input,
      encoding: "utf-8",
    },
  );
}

function listOutsideImports(
  entries: readonly string[],
  followed: readonly string[],
  allowed: readonly string[],
) {
  const visited = new Set<string>();

  const outside = new Set<string>();

  const pending = [...entries];

  for (let file = pending.pop(); file !== undefined; file = pending.pop()) {
    if (!addIfAbsent(visited, file)) {
      continue;
    }

    for (const specifier of listRuntimeImports(file)) {
      if (followed.some((alias) => isWithin(specifier, alias))) {
        pending.push(resolveSource(specifier));
      } else if (
        !allowed.some((alias) => {
          return isWithin(specifier, alias);
        })
      ) {
        outside.add(specifier);
      }
    }
  }

  return { visited, outside: [...outside] };
}

// @debt asserts which modules load, an implementation detail, instead of behaviour
test("the hook's module graph loads only its domain, the program tooling, the file helpers and Node builtins", () => {
  const { visited, outside } = listOutsideImports(
    [
      fileURLToPath(
        new URL("../../../bin/metalbrain/executable.ts", import.meta.url),
      ),
    ],
    followedAliases,
    allowedPrefixes,
  );

  expect(outside).toEqual([]);
  expect(visited.size).toBeGreaterThan(5);
});

// @debt asserts which modules load, an implementation detail, instead of behaviour
test("the call-log and budget actions load only the hook cores, the run's reporting, the file helpers and Node builtins", () => {
  const { outside } = listOutsideImports(
    ["postToolUse", "preToolUse", "thoroughness"].map((action) => {
      return resolveSource(`#bin/metalbrain/hook/claude/actions/${action}.ts`);
    }),
    ["#bin/metalbrain/hook", ...hookCores],
    allowedPrefixes,
  );

  expect(outside).toEqual([]);
});

test(
  "PostToolUse appends the call to its agent's log",
  () => {
    const project = createTemporaryProject();

    const result = runHook(
      project.root,
      "PostToolUse",
      JSON.stringify({
        session_id: "session-1",
        transcript_path: project.resolve("transcript.jsonl"),
        tool_name: "Bash",
        tool_use_id: "toolu_1",
        tool_input: { command: "ls" },
        tool_response: { stdout: "a\n", stderr: "" },
      }),
    );

    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toBe("");

    expect(
      JSON.parse(project.read(".ai/stats/session-1/main.calls.jsonl")),
    ).toMatchObject({
      session: "session-1",
      tool: "Bash",
      command: "ls",
    });
  },
  binaryTimeout,
);

test(
  "a malformed payload writes no line, reports it and exits 0",
  () => {
    const project = createTemporaryProject();

    const result = runHook(project.root, "PostToolUse", "{not json");

    expect(result.status, result.stderr).toBe(0);

    expect(
      parse(outputSchema, JSON.parse(result.stdout)).systemMessage,
    ).toMatch(/^metalbrain hook claude PostToolUse: the checks/v);

    expect(existsSync(project.resolve(".ai/stats"))).toBe(false);
  },
  binaryTimeout,
);

test(
  "an unknown event prints one message naming metalbrain and exits 0",
  () => {
    const project = createTemporaryProject();

    const result = runHook(project.root, "Nope", "{}");

    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout.trim().split("\n")).toHaveLength(1);

    expect(
      parse(outputSchema, JSON.parse(result.stdout)).systemMessage,
    ).toMatch(
      /^metalbrain hook claude Nope: .*unknown command 'Nope'\n.*`pnpm install`, then `pnpm metalbrain sync`/v,
    );
  },
  binaryTimeout,
);

function listLoadedModules(args: readonly string[], input = "") {
  const project = createTemporaryProject({
    "trace.mjs": 'import { registerHooks } from "node:module";\nregisterHooks({ load(url, context, next) { process.stderr.write(`loaded ${url}\\n`); return next(url, context); } });\n',
  });

  const { stderr } = spawnSync(
    process.execPath,
    [
      "--import",
      project.resolve("trace.mjs"),
      getExecutable("metalbrain"),
      ...args,
    ],
    {
      cwd: project.root,
      input,
      encoding: "utf-8",
    },
  );

  const root = new URL("../../../", import.meta.url).href;

  return stderr
    .split("\n")
    .filter((line) => line.startsWith(`loaded ${root}`))
    .map((line) => line.slice(`loaded ${root}`.length));
}

// @debt asserts which modules load, an implementation detail, instead of behaviour
test(
  "a hook run loads no registration module but the hooks'",
  () => {
    const loaded = listLoadedModules(["hook", "claude", "Stop"], "{}").filter(
      (file) => file.startsWith("bin/"),
    );

    expect(loaded).toContain("bin/metalbrain/hook/claude/index.ts");

    expect(
      loaded.filter((file) => {
        return !file.startsWith("bin/metalbrain/hook/");
      }),
    ).toEqual(["bin/metalbrain/executable.ts", "bin/metalbrain/index.ts"]);
  },
  binaryTimeout,
);

// @debt asserts which modules load, an implementation detail, instead of behaviour
test.each([
  { name: "close", modules: ["close", "index"] },
  { name: "list", modules: ["forms", "index", "list"] },
])(
  "help of `backlog $name` loads no other command nor what only actions need",
  ({ name, modules }) => {
    const loaded = listLoadedModules(["backlog", name, "--help"]);

    expect(
      loaded
        .filter((file) => file.startsWith("bin/metalbrain/backlog/"))
        .toSorted(),
    ).toEqual(modules.map((module) => `bin/metalbrain/backlog/${module}.ts`));

    expect(
      loaded.filter((file) => /\/(?:actions|operations)\//v.test(file)),
    ).toEqual([]);
  },
  binaryTimeout,
);
