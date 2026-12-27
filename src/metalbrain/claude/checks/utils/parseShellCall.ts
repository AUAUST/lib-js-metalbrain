import { array, boolean, object, parse, record, string, union } from "valibot";

import { parseJson } from "#foundation/json";
import type { ShellCall } from "#metalbrain/claude/checks/types";
import type { File } from "#types";

const shellCallSchema = union([
  object({
    checkout: string(),
    background: boolean(),
    before: record(string(), string()),
  }),
  object({
    checkout: string(),
    changed: array(string()),
  }),
]);

/**
 * The shell call the file at `path` records as `content`.
 *
 * @throws {Error} The content is no shell call.
 */
export function parseShellCall(content: string, path: File): ShellCall {
  return parse(shellCallSchema, parseJson(content, path));
}
