import { resolve, sep } from "node:path";

import { isWithin } from "#foundation/filesystem/utils/isWithin.ts";
import type { Directory } from "#types";

/**
 * Resolves `paths` against `base`, refusing those outside it.
 *
 * @throws When the resolved path escapes `base`.
 */
export function resolveWithin(base: Directory, ...paths: string[]): string {
  const basePath = resolve(base);

  const path = resolve(basePath, ...paths);

  if (!isWithin(basePath, path)) {
    throw new Error(`Path "${paths.join(sep)}" escapes ${basePath}`);
  }

  return path;
}
