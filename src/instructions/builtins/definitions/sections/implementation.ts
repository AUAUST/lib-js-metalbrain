import { freeze } from "@auaust/toolkit/object";

import { metalbrainPackage } from "#instructions/constants";
import type { InstructionDefinition } from "#instructions/form";

export const implementation = freeze({
  kind: "section",
  name: "implementation",
  title: "Implementation",
  description: "Implement changes with clear ownership and boundaries.",
  category: "workflow",
  default: true,
  body: {
    text: "sections/implementation",
    slots: {
      guides: {
        kind: "fact",
        package: metalbrainPackage,
        name: "guides",
      },
    },
  },
} as const satisfies InstructionDefinition);
