import { createConfigLoader } from "@auaust/nexus/config";

import { findCheckout } from "#metalbrain/hooks";
import type { WarningContext } from "#foundation/options";
import type { MetalbrainConfig } from "#metalbrain/config/apis";
import type { Directory } from "#types";

function createRootCheck(start: Directory) {
  const checkout = findCheckout(start);

  return async (directory: Directory): Promise<boolean> => {
    const { root = start } = (await checkout) ?? {};

    return directory === root;
  };
}

const loader = createConfigLoader({
  name: "metalbrain",
  createRootCheck,
});

/**
 * Loads metalbrain's config for `start`, an absolute path: the nearest one up to
 * the Git root, or in `start` alone outside a repository; `undefined` when there
 * is none. Its options are checked once loaded, warning through `context`.
 *
 * @throws {Error} The file fails to import or exports no object, or a directory
 * holds several of the config's files.
 */
export async function loadConfig(
  start: Directory,
  context: WarningContext,
): Promise<MetalbrainConfig | undefined> {
  const { root, file, input } = await loader.load(start);

  if (file === undefined) {
    return;
  }

  const {
    createMetalbrainConfig,
  } = await import("#metalbrain/config/factories/createMetalbrainConfig.ts");

  return createMetalbrainConfig(
    {
      root,
      file,
      input,
    },
    context,
  );
}
