import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import type { HostFilesystem } from "@auaust/metalbrain/hosting/v1";

/**
 * A host's files on disk, offering only what the entry declares it calls.
 */
export function createHostFilesystem(root: string): HostFilesystem {
  const {
    globSync,
    existsSync,
    statSync,
  } = process.getBuiltinModule("node:fs");

  function glob(patterns: string | readonly string[]) {
    return globSync(patterns, { cwd: root }).toSorted();
  }

  return {
    async read(file) {
      return existsSync(join(root, file))
        ? readFileSync(join(root, file), "utf-8")
        : undefined;
    },
    async exists(file) {
      return existsSync(join(root, file));
    },
    async isDirectory(directory) {
      return (
        statSync(join(root, directory), {
          throwIfNoEntry: false,
        })?.isDirectory() === true
      );
    },
    async glob(patterns) {
      return glob(patterns);
    },
    async list(directory) {
      return glob(`${directory}/**/*.*`);
    },
    async write(file, content) {
      mkdirSync(dirname(join(root, file)), { recursive: true });
      writeFileSync(join(root, file), content);
    },
    async remove(file) {
      rmSync(join(root, file), { force: true });
    },
    changes: () => [],
  };
}
