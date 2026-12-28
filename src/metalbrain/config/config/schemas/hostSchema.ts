import { custom, exactOptional, looseObject, string } from "valibot";

import {
  declare,
  renderOptionPath,
  type OptionPath,
  type Resolution,
} from "@auaust/nexus/options";
import { isFunction } from "@auaust/toolkit";
import { entries, fromEntries, keys } from "@auaust/toolkit/object";

import type { HostFunctions } from "#metalbrain/config/ports";

function functionSchema<Name extends keyof HostFunctions>() {
  return exactOptional(
    custom<NonNullable<HostFunctions[Name]> | false>((value) => {
      return value === false || isFunction(value);
    }, "Expected a function, or `false` to give none"),
  );
}

const functions = {
  listComments: functionSchema<"listComments">(),
  lintEdit: functionSchema<"lintEdit">(),
  format: functionSchema<"format">(),
  listLinkedCheckouts: functionSchema<"listLinkedCheckouts">(),
  listLocalFiles: functionSchema<"listLocalFiles">(),
  locateCache: functionSchema<"locateCache">(),
  describeOption: functionSchema<"describeOption">(),
  listFeatures: functionSchema<"listFeatures">(),
  listDirectives: functionSchema<"listDirectives">(),
  listFillers: functionSchema<"listFillers">(),
  listRuleGenerators: functionSchema<"listRuleGenerators">(),
  listDeniedPermissions: functionSchema<"listDeniedPermissions">(),
  locateExport: functionSchema<"locateExport">(),
  findGateBypass: functionSchema<"findGateBypass">(),
  listBinaryTraps: functionSchema<"listBinaryTraps">(),
  checkStop: functionSchema<"checkStop">(),
} satisfies Record<keyof HostFunctions, unknown>;

function warn(
  { locate, report }: Resolution<unknown>,
  kind: "unknown" | "unmatched",
  option: OptionPath,
  reason: string,
) {
  const source = locate?.(option) ?? "";

  report?.({
    key: JSON.stringify([kind, source, option]),
    kind,
    severity: "warning",
    source,
    option,
    reason,
    message: `${source}: ${renderOptionPath(option)} ${reason}`,
  });
}

export const hostSchema = declare(
  looseObject({
    package: exactOptional(string()),
    ...functions,
  }),
  {
    description: "The answers only the program hosting metalbrain can give, each a function, or `false` for one it chooses not to give, with the `package` giving them.",
    optional: {
      value: {},
    },
    adjust({ package: owner, ...given }, _fallback, resolution): HostFunctions {
      for (const name of keys(given)) {
        if (!Object.hasOwn(functions, name)) {
          warn(
            resolution,
            "unknown",
            [...resolution.path, name],
            `is ignored, as this version of metalbrain does not know it: update @auaust/metalbrain, check its spelling, or, where metalbrain dropped it, update ${owner ?? "the package giving it"}`,
          );
        }
      }

      const missing = keys(functions).filter((name) => {
        return !Object.hasOwn(given, name);
      });

      if (owner !== undefined && missing.length > 0) {
        warn(
          resolution,
          "unmatched",
          resolution.path,
          `gives neither a function nor \`false\` for ${missing
            .map((name) => {
              return `\`${name}\``;
            })
            .join(", ")}, left at metalbrain's default: update ${owner}`,
        );
      }

      return fromEntries(
        entries(given).filter(([name, answer]) => {
          return Object.hasOwn(functions, name) && answer !== false;
        }),
      ) as HostFunctions;
    },
  },
);
