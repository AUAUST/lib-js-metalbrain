import type { EntryShape } from "@auaust/nexus/extensions";

import type { InstructionDocument } from "#metalbrain/instructions/form/types/InstructionDocument.ts";

/**
 * A document a package publishes under a name, for any instruction to read or
 * place; it installs only where one does.
 */
export interface DocumentDefinition
  extends InstructionDocument, Pick<EntryShape, "formerNames"> {
  readonly kind: "document";
  readonly name: string;
}
