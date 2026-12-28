import { subscribe } from "node:diagnostics_channel";
import { basename } from "node:path";
import type { ChildProcess } from "node:child_process";

import { hookMeasurePrefix } from "#metalbrain/hooks/constants";

const subcommand = /^[a-z][a-z\-]*$/v;

function nameCommand({ spawnfile, spawnargs }: ChildProcess): string {
  const [, first = ""] = spawnargs;

  const name = basename(spawnfile);

  return subcommand.test(first) ? `${name} ${first}` : name;
}

function measureExternal(name: string, start: number): void {
  performance.measure(`${hookMeasurePrefix}external:${name}`, { start });
}

// @debt a command run through `spawnSync` counts as its caller's time, as Node announces none
/**
 * Measures each command and request this process waits for from now on,
 * metalbrain's and its host's alike.
 */
export function watchHookExternals(): void {
  subscribe("child_process", (message) => {
    const { process: child } = message as { readonly process: ChildProcess };

    const start = performance.now();

    child.once("exit", () => {
      measureExternal(nameCommand(child), start);
    });
  });

  const requests = new WeakMap<object, number>();

  subscribe("undici:request:create", (message) => {
    const { request } = message as { readonly request: object };

    requests.set(request, performance.now());
  });

  for (const end of ["undici:request:trailers", "undici:request:error"]) {
    subscribe(end, (message) => {
      const { request } = (
        message as {
          readonly request: { readonly origin: string | URL };
        }
      );

      const start = requests.get(request);

      if (start !== undefined) {
        measureExternal(String(request.origin), start);
      }
    });
  }
}
