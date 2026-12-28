import { custom, exactOptional, looseObject, string } from "valibot";

import { declare } from "@auaust/nexus/options";
import { isFunction } from "@auaust/toolkit";
import { entries, fromEntries, keys } from "@auaust/toolkit/object";

import { createOptionWarning } from "#metalbrain/config/utils/createOptionWarning.ts";
import { createUnknownWarning } from "#metalbrain/config/utils/createUnknownWarning.ts";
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
  listLintedEndings: functionSchema<"listLintedEndings">(),
  format: functionSchema<"format">(),
  listLinkedCheckouts: functionSchema<"listLinkedCheckouts">(),
  locateCache: functionSchema<"locateCache">(),
  describeOption: functionSchema<"describeOption">(),
  locateExport: functionSchema<"locateExport">(),
  findGateBypass: functionSchema<"findGateBypass">(),
  listBinaryTraps: functionSchema<"listBinaryTraps">(),
  checkStop: functionSchema<"checkStop">(),
} satisfies Record<keyof HostFunctions, unknown>;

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
    adjust(
      { package: owner, ...given },
      _fallback,
      { path, locate, report },
    ): HostFunctions {
      for (const name of keys(given)) {
        if (Object.hasOwn(functions, name)) {
          continue;
        }

        const option = [...path, name];

        report?.(
          createUnknownWarning({
            source: locate?.(option) ?? "",
            option,
            host: owner,
          }),
        );
      }

      const missing = keys(functions).filter((name) => {
        return !Object.hasOwn(given, name);
      });

      if (owner !== undefined && missing.length > 0) {
        const names = missing.map((name) => `\`${name}\``).join(", ");

        report?.(
          createOptionWarning({
            kind: "unmatched",
            source: locate?.(path) ?? "",
            option: path,
            reason: `gives neither a function nor \`false\` for ${names}, left at metalbrain's default: update ${owner}`,
          }),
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
