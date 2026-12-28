import type { GenericSchema } from "valibot";

import {
  OptionsError,
  readOptions,
  type Declaration,
  type Finding,
  type OptionReading,
  type Package,
} from "@auaust/nexus/options";

import { listUnknownKeys } from "#metalbrain/config/utils/listUnknownKeys.ts";
import { omitPath } from "#metalbrain/config/utils/omitPath.ts";
import type { File } from "#types";

function listRefusedKeys(
  { findings }: OptionsError,
  schema: GenericSchema,
  value: unknown,
) {
  const refused = new Set(findings.map(({ option }) => JSON.stringify(option)));

  return listUnknownKeys(schema, value).filter((path) => {
    return refused.has(JSON.stringify(path));
  });
}

/**
 * What `declaration` makes of the `value` stated in `file`, leaving out each key
 * it does not know, once told to `reportUnknown`.
 *
 * @throws {OptionsError} `value` is refused, for an unknown key too without
 * `reportUnknown`.
 */
export function readStatedOptions<Input, Output, Context>(
  declaration: Declaration<Input, Output, Context>,
  {
    owner,
    file,
    value,
    report,
    reportUnknown,
  }: {
    readonly owner: Package;
    readonly file: File;
    readonly value: unknown;
    report(finding: Finding): void;
    reportUnknown?(option: readonly string[]): void;
  },
): OptionReading<Input, Output, Context> {
  try {
    return readOptions(declaration, {
      owner,
      sources: [
        {
          name: file,
          kind: "statement",
          value,
        },
      ],
      report,
    });
  } catch (error) {
    if (reportUnknown === undefined || !(error instanceof OptionsError)) {
      throw error;
    }

    const unknown = listRefusedKeys(error, declaration.schema, value);

    if (unknown.length === 0) {
      throw error;
    }

    let known = value;

    for (const option of unknown) {
      reportUnknown(option);

      known = omitPath(known, option);
    }

    return readStatedOptions(declaration, {
      owner,
      file,
      value: known,
      report,
      reportUnknown,
    });
  }
}
