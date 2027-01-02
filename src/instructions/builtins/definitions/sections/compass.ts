import { freeze } from "@auaust/toolkit/object";

import { metalbrainPackage } from "#instructions/constants";
import type { InstructionDefinition } from "#instructions/form";

export const compass = freeze({
  kind: "section",
  name: "compass",
  title: "Compass",
  description: "What the project does, from `agents.compass`, and how every piece of work's Compass composes from it.",
  category: "workflow",
  default: true,
  body: {
    text: "sections/compass",
    slots: {
      "compass": {
        kind: "fact",
        package: metalbrainPackage,
        name: "compass",
      },
      "compass-option": {
        kind: "fact",
        package: metalbrainPackage,
        name: "compass-option",
      },
      "sync-command": {
        kind: "fact",
        package: metalbrainPackage,
        name: "sync-command",
      },
    },
  },
} as const satisfies InstructionDefinition);
