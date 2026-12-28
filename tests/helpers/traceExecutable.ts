import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { getExecutable } from "#tests/helpers/getExecutable.ts";

const traceFile = "trace.jsonl";

/**
 * Preloaded module writing each module the process loads, with its size, and
 * each command it starts.
 */
const preload = `
import { ChildProcess } from "node:child_process";
import { appendFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { basename } from "node:path";

function trace(entry) {
  appendFileSync(process.env.TRACE_FILE, JSON.stringify(entry) + "\\n");
}

registerHooks({
  load(url, context, nextLoad) {
    const result = nextLoad(url, context);

    if (url.startsWith("file:")) {
      trace({ module: url, bytes: Buffer.byteLength(result.source ?? "") });
    }

    return result;
  },
});

const { spawn } = ChildProcess.prototype;

ChildProcess.prototype.spawn = function (options) {
  trace({ command: basename(options.file) });

  return spawn.call(this, options);
};
`;

type TraceEntry =
  | { readonly module: string; readonly bytes: number }
  | { readonly command: string };

/**
 * Runs metalbrain in `cwd`, given `payload` as JSON on its standard input, with
 * the modules it loaded and the commands it started.
 */
export function traceExecutable(
  cwd: string,
  args: readonly string[],
  payload: object,
) {
  const file = join(cwd, traceFile);

  const { status, stdout, stderr } = spawnSync(
    process.execPath,
    [
      "--import",
      `data:text/javascript,${encodeURIComponent(preload)}`,
      getExecutable("metalbrain"),
      ...args,
    ],
    {
      cwd,
      encoding: "utf-8",
      input: JSON.stringify(payload),
      env: { ...process.env, TRACE_FILE: file },
    },
  );

  const entries = (existsSync(file) ? readFileSync(file, "utf-8") : "")
    .split("\n")
    .filter((line) => line !== "")
    .map((line) => {
      return JSON.parse(line) as TraceEntry;
    });

  const loaded = entries.filter((entry) => "module" in entry);

  return {
    status,
    stdout,
    stderr,
    modules: loaded.map(({ module }) => module),
    bytes: loaded.reduce((sum, { bytes }) => sum + bytes, 0),
    commands: entries
      .filter((entry) => "command" in entry)
      .map(({ command }) => command),
  };
}
