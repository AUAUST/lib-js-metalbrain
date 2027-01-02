import { freeze } from "@auaust/toolkit/object";

import {
  consultDocument,
  placeDocument,
  type InstructionDefinition,
} from "#instructions/form";

export const instructionWriting = freeze({
  kind: "skill",
  name: "instruction-writing",
  title: "Instruction writing",
  description: "Turn a request about agent instructions, in whatever form it arrives, into the instructions it implies, grounded in current model guidance, and read them as each target agent would before reporting; or audit instructions for conflicts, gaps and misplaced rules without changing them. Use for every change to instructions that determine agent behavior, and for audits of them.",
  category: "workflow",
  body: {
    text: "skills/instruction-writing",
    slots: {
      "analysis": consultDocument("analysis", "always"),
      "request-analysis": consultDocument("request-analysis", "always"),
      "drafting": consultDocument(
        { text: "skills/instruction-writing/drafting" },
        "always",
      ),
      "model-facts": consultDocument(
        { text: "skills/instruction-writing/model-facts" },
        "always",
      ),
      "audit": consultDocument(
        { text: "skills/instruction-writing/audit" },
        "condition",
      ),
      "dispatched": placeDocument("dispatched"),
    },
  },
} as const satisfies InstructionDefinition);
