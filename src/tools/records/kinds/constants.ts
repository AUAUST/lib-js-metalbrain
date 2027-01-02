import { freeze } from "@auaust/toolkit/object";

import { backlog } from "#tools/records/backlog/constants";
import { logKinds } from "#tools/records/logs/constants";
import type { RecordKind } from "#tools/records/store";

export const recordKinds = freeze([
  backlog,
  ...logKinds,
] as const) satisfies readonly RecordKind[];
