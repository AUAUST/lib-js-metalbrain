import type { Filesystem } from "#foundation/filesystem";
import type { HostFilesystem } from "#metalbrain/hosting/ports";

function refuseSettling(): never {
  throw new Error("The host settles the files metalbrain stages");
}

/**
 * `filesystem` as metalbrain reads and stages files, calling only what
 * `HostFilesystem` declares and never settling the staged files.
 */
export function createHostedFilesystem(filesystem: HostFilesystem): Filesystem {
  return {
    read: (file) => filesystem.read(file),
    exists: (file) => filesystem.exists(file),
    isDirectory: (directory) => filesystem.isDirectory(directory),
    glob: (patterns) => filesystem.glob(patterns),
    list: (directory) => filesystem.list(directory),
    write: (file, content) => filesystem.write(file, content),
    remove: (file) => filesystem.remove(file),
    changes: () => {
      return filesystem.changes().map(({ file }) => {
        return { file, status: "outdated" };
      });
    },
    discard: refuseSettling,
    flush: refuseSettling,
  };
}
