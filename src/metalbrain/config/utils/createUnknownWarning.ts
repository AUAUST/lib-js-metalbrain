import type { Finding, OptionPath } from "@auaust/nexus/options";

import { createOptionWarning } from "#metalbrain/config/utils/createOptionWarning.ts";

/**
 * The warning on what a host states and this version of metalbrain does not know,
 * `host` being the package stating it.
 */
export function createUnknownWarning({
  source,
  option,
  host = "the package giving it",
}: {
  readonly source: string;
  readonly option: OptionPath;
  readonly host?: string | undefined;
}): Finding {
  return createOptionWarning({
    kind: "unknown",
    source,
    option,
    reason: `is ignored, as this version of metalbrain does not know it: update @auaust/metalbrain, check its spelling, or, where metalbrain dropped it, update ${host}`,
  });
}
