import type { Filesystem } from "#project/files";
import type {
  AgentCheckFinding,
  HookConditions,
  HookRoots,
} from "#runtimes/types";

/**
 * Checks the settings sync writes for a runtime, whose hook commands find the
 * project through `roots` and carry `conditions`.
 */
export type RuntimeSettingsCheck = (
  filesystem: Filesystem,
  roots: HookRoots,
  conditions: HookConditions,
) => Promise<readonly Pick<AgentCheckFinding, "status" | "message">[]>;
