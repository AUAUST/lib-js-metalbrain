import { object, optional, string } from "valibot";

import { validate } from "#foundation/validation";
import type { ScratchCopy } from "#metalbrain/scratch/types";
import type { File } from "#types";

const scratchCopySchema = object({
  path: string(),
  identity: object({
    device: string(),
    inode: string(),
    born: string(),
  }),
  session: string(),
  created: string(),
  outside: optional(string()),
});

/**
 * @throws When `text`, read from `file`, is no scratch copy's record.
 */
export function parseScratchCopy(text: string, file: File): ScratchCopy {
  return validate(
    scratchCopySchema,
    JSON.parse(text),
    `scratch record ${file}`,
  );
}
