import { defined } from "@auaust/toolkit/object";

import { observationKind } from "#tools/records/store/constants";
import type { LogDeclaration } from "#tools/records/logs/types";
import type { RecordKind } from "#tools/records/store";

/**
 * The record kind a project's `declaration` states.
 */
export function createLogKind({
  name,
  prefix,
  purpose,
  closing,
}: LogDeclaration): RecordKind {
  return {
    ...observationKind,
    name,
    namespace: prefix,
    purpose,
    location: { file: `.ai/${name}.yml` },
    ...defined({ closing }),
  };
}
