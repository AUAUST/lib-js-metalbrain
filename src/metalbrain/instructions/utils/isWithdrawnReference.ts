import { values } from "@auaust/toolkit/object";

import { instructionDirectories } from "#metalbrain/instructions/constants";
import { readPackageName } from "#metalbrain/instructions/utils/readPackageName.ts";
import type { InstructionRegistry } from "#metalbrain/instructions/types";

/**
 * Whether `reference` names an instruction which a package defining some does
 * not install, one left out or turned off: the text shipped at its path is no
 * instruction by itself.
 */
export function isWithdrawnReference(
  reference: string,
  instructions: InstructionRegistry,
): boolean {
  const name = readPackageName(reference);

  const own = instructions.filter((registered) => {
    return readPackageName(registered.reference) === name;
  });

  const isEntry = values(instructionDirectories).some((directory) => {
    const [, file] = reference.split(`/${directory}/`);

    return file !== undefined && !file.includes("/");
  });

  return (
    isEntry &&
    own.some(({ text }) => "document" in text) &&
    !own.some((registered) => {
      return (
        registered.reference === reference &&
        (registered.active || "source" in registered.text)
      );
    })
  );
}
