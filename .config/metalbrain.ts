import { defineMetalbrainConfig } from "@auaust/engrenage/metalbrain";

export default defineMetalbrainConfig.at(import.meta.url)({
  compass: "Metalbrain gives any project what it needs to work with coding agents: the instructions they follow, the records and issues they keep, and the hooks and commands that guide, check and dispatch them. It knows a project through its own configuration.",
  instructions: {
    texts: ".config/metalbrain/instructions",
    version: "2.2",
    entries: [
      {
        kind: "guide",
        name: "adding-a-command",
        title: "Adding a command",
        description: "When the `metalbrain` CLI gains a command, a subcommand or a group.",
        body: { text: "guides/adding-a-command" },
      },
    ],
  },
  github: {
    labels: {
      Agents: "Agent runtimes: their settings, hooks, guards, dispatch, models and efforts.",
      CLI: "Commands, actions and process handling.",
      Configuration: "Metalbrain's config file, its options, and the host answering for a project.",
      Dependencies: "Dependencies and their upgrades, `@auaust/engrenage` included.",
      Documentation: "Public documentation: README, JSDoc and contract docs.",
      Extensions: "Packages contributing instructions, and the registry holding them.",
      Foundations: "The low-level modules every domain builds on: files, options, references.",
      Instructions: "Instruction content: AGENTS.md sections, rule files, skills and shared files.",
      Linting: "Lint rules and conventions, other than structure boundaries.",
      Packaging: "Build outputs, entries and exports, the emitted manifest and bundling.",
      Planning: "The issue contract, drafts, planning commands and the GitHub snapshot.",
      Records: "The backlog, agent logs and debt markers.",
      Release: "Changesets, versions, changelogs and publishing workflows.",
      Structure: "Namespaces, domains, roles, aliases, barrels, project maps and import boundaries.",
      Sync: "Writing the agent files of a project and checking them.",
      Tests: "The test suites, their layout, helpers and fixtures.",
    },
  },
});
