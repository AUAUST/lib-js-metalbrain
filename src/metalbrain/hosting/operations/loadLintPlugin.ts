import type { ESLint } from "eslint";

/**
 * Metalbrain's ESLint plugin, imported only when called, as `eslint` is
 * an optional peer.
 */
export async function loadLintPlugin(): Promise<ESLint.Plugin> {
  const { metalbrainPlugin } = await import("#metalbrain/lint");

  return metalbrainPlugin;
}
