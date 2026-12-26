import { isArray, isString } from "@auaust/toolkit";

import { splitRecordSite } from "#metalbrain/records/utils/splitRecordSite.ts";
import type { RecordKind } from "#metalbrain/records/types";

/**
 * The sites of `entry` without their lines, trailing slashes left out: its paths,
 * and its issues and repositories as written.
 */
export function listRecordPaths(
  { fields }: RecordKind,
  entry: Readonly<Record<string, unknown>>,
): string[] {
  return Object.keys(fields)
    .filter((key) => fields[key]?.type === "sites")
    .flatMap((key) => {
      const sites = entry[key];

      return isArray(sites) ? sites.filter(isString) : [];
    })
    .map((site) => splitRecordSite(site).path.replace(/\/+$/u, ""));
}
