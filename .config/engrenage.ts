import { defineConfig } from "@auaust/engrenage/config";

export default defineConfig({
  preset: "library",
  visibility: "private",
  environments: {
    src: {
      execution: { globals: "node", syntax: 24 },
    },
  },
  src: {
    structure: {
      purpose: "The published package, within the Compass.",
    },
  },
  tests: {
    structure: {
      purpose: "Behavior tests of the package, run against source and build.",
    },
  },
  tooling: {
    structure: {
      purpose: "Scripts and local tool extensions maintaining this repository.",
    },
  },
  agents: {
    preferred: ["claude"],
    attribution: false,
  },
});
