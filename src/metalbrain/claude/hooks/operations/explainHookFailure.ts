import { inspect } from "node:util";

import { isText } from "#metalbrain/hooks";

// @debt restates `describeThrown` of `foundation/thrown` with Node's `inspect`, kept out so the hook loads only Node builtins
function describeThrown(value: unknown): string {
  if (value instanceof Error) {
    return value.message;
  }

  return isText(value) ? value : inspect(value, { breakLength: Infinity });
}

/**
 * What `error` costs the hook it kept from running whole, with its fix.
 */
export function explainHookFailure(error: unknown): string {
  return `the checks needing what failed are off: ${describeThrown(error)}\nFix what this names; for a missing package or an unknown command, run \`pnpm install\`, then \`pnpm metalbrain sync\`.`;
}
