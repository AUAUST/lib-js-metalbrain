import { getRunContext } from "@auaust/extendo";
import type { Reporter } from "@auaust/extendo/reports";

import { refuseFallback } from "#tests/helpers/refuseFallback.ts";
import {
  createClaudeHost,
  createCommandHost,
  createConfigProvider,
} from "#workflows/commands";
import type { HookGuards } from "#workflows/config";

/**
 * Metalbrain's hosts over the projects its own config states, any other failing,
 * reporting to the program running unless `getReporter` names another. `guards`
 * stand for those of the projects' host.
 *
 * @effectful
 */
export function createOwnHosts(
  getReporter: () => Reporter = () => getRunContext().reporter,
  guards?: HookGuards,
) {
  const provider = createConfigProvider({
    loadFallback: refuseFallback,
    getReporter,
  });

  return {
    commandHost: createCommandHost(provider, getReporter),
    claudeHost: createClaudeHost(() => {
      return Promise.resolve(
        guards === undefined
          ? provider
          : { ...provider, loadGuards: () => Promise.resolve(guards) },
      );
    }),
  };
}
