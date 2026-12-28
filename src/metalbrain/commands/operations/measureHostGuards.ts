import { measureHookPart } from "#metalbrain/hooks";
import type { HookGuards } from "#metalbrain/config";

/**
 * `guards` with the time of each counted as the host's in its hook call.
 */
export function measureHostGuards({
  findGateBypass,
  listBinaryTraps,
  checkStop,
}: HookGuards): HookGuards {
  return {
    ...(findGateBypass && {
      findGateBypass(command) {
        return measureHookPart("host", () => findGateBypass(command));
      },
    }),
    ...(listBinaryTraps && {
      async listBinaryTraps() {
        const traps = await measureHookPart("host", () => listBinaryTraps());

        return traps.map((trap) => {
          return {
            ...trap,
            load() {
              return measureHookPart("host", () => trap.load());
            },
          };
        });
      },
    }),
    ...(checkStop && {
      checkStop(directory, run) {
        return measureHookPart("host", () => checkStop(directory, run));
      },
    }),
  };
}
