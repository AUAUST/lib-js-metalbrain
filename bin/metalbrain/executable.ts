#!/usr/bin/env node

import { launch } from "@auaust/extendo/launch";

// @debt a hook whose program fails to load exits 1 instead of failing open with a message, since the failure handler runs only once the program loads
await launch(async () => {
  const [
    { program },
    { createMetalbrain, reportFailure },
  ] = await Promise.all([import("@auaust/extendo"), import("#bin/metalbrain")]);

  return {
    program: program({
      root: createMetalbrain({
        loadProvider(directory) {
          return Promise.reject(
            new Error(
              `No .config/metalbrain.ts found from ${directory} up: create it to state the project's metalbrain config`,
            ),
          );
        },
      }),
    }),
    onError: reportFailure,
    async resolveDebug(context) {
      const { loadConfig } = await import("#metalbrain/config");

      await loadConfig(process.cwd(), context);
    },
  };
});
