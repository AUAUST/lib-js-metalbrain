import type { DocumentCondition } from "#metalbrain/instructions/form/types/DocumentCondition.ts";
import type { DocumentReference } from "#metalbrain/instructions/form/types/DocumentReference.ts";
import type { FactPart } from "#metalbrain/instructions/form/types/FactPart.ts";
import type { InstructionDocument } from "#metalbrain/instructions/form/types/InstructionDocument.ts";
import type { ListJoin } from "#metalbrain/instructions/form/types/ListJoin.ts";
import type { ReadNeed } from "#metalbrain/instructions/types";

/**
 * What a slot takes: a text, the paths of documents to read, a document's own
 * text, a fact, or the condition of the regions of its name.
 */
export type DocumentPart =
  | FactPart
  | { readonly kind: "value"; readonly value: string }
  | {
      readonly kind: "read";
      readonly documents: readonly (InstructionDocument | DocumentReference)[];
      readonly need: ReadNeed;
      /**
       * How several paths read, which more than one document must state.
       */
      readonly join?: ListJoin | undefined;
    }
  | {
      readonly kind: "place";
      readonly document: InstructionDocument | DocumentReference;
    }
  | { readonly kind: "condition"; readonly test: DocumentCondition };
