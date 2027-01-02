import { defined } from "@auaust/toolkit/object";

import { observationKind, workKind } from "#tools/records/store/constants";
import type { LogDeclaration } from "#tools/records/logs/types";
import type { RecordKind } from "#tools/records/store";

/**
 * The record kind a project's `declaration` states.
 */
export function createLogKind(declaration: LogDeclaration): RecordKind {
  const { name, prefix, purpose, closing } = declaration;

  const stated = {
    name,
    namespace: prefix,
    purpose,
    ...defined({ closing }),
  };

  return declaration.kind === "work"
    ? {
        ...workKind,
        ...stated,
        location: { directory: `.ai/${name}` },
        ...defined({ groupsApart: declaration.groupsApart }),
      }
    : {
        ...observationKind,
        ...stated,
        location: { file: `.ai/${name}.yml` },
      };
}
