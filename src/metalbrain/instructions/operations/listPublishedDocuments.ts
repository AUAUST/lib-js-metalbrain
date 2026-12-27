import { filterMap } from "@auaust/toolkit/array";

import { getPackageName } from "#metalbrain/instructions/utils/getPackageName.ts";
import type {
  InstructionSlot,
  PublishedDocument,
} from "#metalbrain/instructions/types";

/**
 * Every document the packages of `registry` publish, whether or not their
 * extensions are active: a document installs only where an instruction reads it.
 *
 * @throws {Error} A package publishes one but declares no root.
 */
export function listPublishedDocuments(
  registry: Pick<InstructionSlot<never>, "leftOut" | "registered">,
): readonly PublishedDocument[] {
  return filterMap(
    [
      ...registry.registered("agents.instructions"),
      ...registry.leftOut("agents.instructions"),
    ],
    ({ entry, extension, formerNames = [] }) => {
      if (entry.kind !== "document") {
        return;
      }

      const { name, text, slots } = entry;

      if (extension.root === undefined) {
        throw new Error(
          `${extension.name} publishes the document "${name}" but declares no root shipping its text`,
        );
      }

      return {
        package: getPackageName(extension),
        origin: extension.root,
        names: [name, ...formerNames],
        document: { text, slots },
      };
    },
  );
}
