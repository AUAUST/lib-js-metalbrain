import { listReferenceFiles } from "#instructions/operations/listReferenceFiles.ts";
import { listReferences } from "#instructions/utils/listReferences.ts";
import type { Filesystem } from "#project/files";
import type { Globs } from "#types";

/**
 * The references the blocks of `instructionFiles` name.
 */
export async function listInstalledReferences(config: {
  filesystem: Filesystem;
  instructionFiles: Globs;
}): Promise<ReadonlySet<string>> {
  const files = await listReferenceFiles(config);

  const contents = await Promise.all(
    files.map((file) => config.filesystem.read(file)),
  );

  return new Set(contents.flatMap((content = "") => listReferences(content)));
}
