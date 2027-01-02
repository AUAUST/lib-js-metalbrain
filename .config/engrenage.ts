import { defineConfig } from "@auaust/engrenage/config";
import { role, utils } from "@auaust/engrenage/roles";

const config = role({
  name: "config",
  purpose: "Everything that configures the domain: its definer, option declarations and sections.",
  strict: true,
  exports: "named-match",
  roles: [
    {
      name: "definers",
      purpose: "The domain's `define…Config` definer.",
      // @debt `defineConfig.ts` matches in every domain only so the `config` domain's definer drops the doubled `Config`
      file: ["define<Domain>Config.ts", "defineConfig.ts"],
      unique: true,
      exports: "named-match",
      effects: { evaluation: "confined", invocation: "effectful" },
    },
    {
      name: "schemas",
      purpose: "Validation schemas of the option declarations.",
      accepts: "*Schema.ts",
      exports: "named-match",
      effects: "confined",
    },
    {
      name: "declarers",
      purpose: "Functions creating option declarations.",
      accepts: "declare*.ts",
      exports: "named-match",
      effects: "confined",
    },
  ],
});

const plugins = role({
  name: "plugins",
  purpose: "The tool's own plugins, one per module.",
  exports: "named-match",
  effects: { evaluation: "confined", invocation: "effectful" },
});

const rules = role({
  name: "rules",
  purpose: "ESLint rules, one per module.",
  exports: "named-match",
  effects: { evaluation: "confined", invocation: "effectful" },
});

const definedKinds = [
  ["sections", "Sections of the root instruction file, one per module."],
  ["rules", "Rules, one per module."],
  ["skills", "Skills, one per module."],
  ["guides", "Guides, one per module."],
  ["documents", "Documents published by name, one per module."],
] as const;

// @provisional probes whether the role fits other packages, decided when engrenage moves its instructions
const definitions = role({
  name: "definitions",
  purpose: "The instructions the domain defines, each beside the Markdown only it reads, by kind.",
  strict: true,
  exports: "named-match",
  effects: "confined",
  roles: [
    ...definedKinds.map(([name, purpose]) => {
      return {
        name,
        purpose,
        accepts: ["*.ts", "**/*.md"],
        nesting: 1,
        index: true,
        exports: "named-match" as const,
        effects: "confined",
        companions: `src/**/definitions/${name}/<name>.md`,
      };
    }),
    {
      name: "agents",
      purpose: "Agents, one per module, each taking a skill's body.",
      accepts: "*.ts",
      index: true,
      exports: "named-match",
      effects: "confined",
    },
  ],
});

const strictUtils = utils({
  exports: { values: "named-match", types: "none" },
});

export default defineConfig({
  preset: "library",
  visibility: "private",
  extensions: {
    "@auaust/extendo": {},
  },
  github: {
    repositories: {
      "metalbrain": {
        repository: "AUAUST/lib-js-metalbrain",
        visibility: "public",
      },
      "engrenage": {
        repository: "AUAUST/lib-js-engrenage",
        visibility: "public",
      },
      "toolkit": {
        repository: "AUAUST/lib-js-toolkit",
        visibility: "public",
      },
      "extendo": {
        repository: "AUAUST/lib-js-extendo",
        visibility: "public",
      },
      "interscript": {
        repository: "AUAUST/clients-intscr-shopify",
        visibility: "private",
      },
      "admin-bureau": {
        repository: "AUAUST/tools-admin-bureau",
        visibility: "private",
      },
    },
  },
  environments: {
    src: {
      execution: { globals: "node", syntax: 24 },
    },
  },
  src: {
    roles: [strictUtils, config, definitions, plugins, rules],
  },
  tests: {
    mirror: true,
    roles: [config, plugins],
    structure: {
      purpose: "Behavior tests of the package, run against source and build.",
    },
  },
  data: {
    exports: {
      "./templates/*.md": "data/metalbrain/templates/*.md",
      "./rules/*.md": "data/metalbrain/rules/*.md",
      "./sections/*.md": "data/metalbrain/sections/*.md",
      "./skills/*.md": "data/metalbrain/skills/*.md",
      "./shared/*.md": "data/metalbrain/shared/*.md",
      "./package.json": "package.json",
    },
  },
  tooling: {
    structure: {
      purpose: "Scripts and local tool extensions maintaining this repository.",
    },
  },
  bin: {
    selfLink: false,
  },
  agents: {
    preferred: ["claude"],
    attribution: false,
  },
});
