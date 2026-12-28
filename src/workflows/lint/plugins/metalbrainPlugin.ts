import type { ESLint } from "eslint";

import { debtMarkers } from "#workflows/lint/rules/debtMarkers.ts";
import type { MetalbrainRules } from "#workflows/lint/types";

/**
 * The ESLint plugin of metalbrain's formats: its `recommended` pack reports
 * what breaks them.
 */
export const metalbrainPlugin = {
  meta: {
    name: "metalbrain",
    namespace: "metalbrain",
  },
  rules: {
    "debt-markers": debtMarkers,
  },
  configs: {
    recommended: {
      rules: {
        "metalbrain/debt-markers": "error",
      } satisfies MetalbrainRules,
    },
  },
} satisfies ESLint.Plugin;
