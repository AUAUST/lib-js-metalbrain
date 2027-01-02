# @auaust/metalbrain

What a project needs to work with coding agents: the instructions they follow, the records and issues they keep, and the hooks and commands that guide, check and dispatch them. `pnpm metalbrain --help` lists the commands.

## Hosting metalbrain

A tool runs metalbrain on the projects it serves through two contracts:

| Contract                                  | Direction                                                                                |
| ----------------------------------------- | ---------------------------------------------------------------------------------------- |
| `@auaust/metalbrain/hosting/v1`           | Functions the tool calls, over the filesystem and reporter it hands in                   |
| The `host` option of the project's config | Functions metalbrain calls on the tool, typed `HostInput` in `@auaust/metalbrain/config` |

Open the entry with `createSurfaceOpener` of `@auaust/nexus/surfaces`, which names the package to update when a function is missing, and declare metalbrain as a peer with an open range, such as `>=0.6.0`.

### Promised

Whatever release of metalbrain a project installs, as long as it offers `hosting/v1`:

- No function goes, asks more or answers less. New functions, optional parameters and fields of an answer may come.
- The filesystem and reporter need no method beyond those `HostFilesystem` and `HostReporter` require in the first release.
- Each host function stays optional and is called and read as before. A changed one takes a new name.
- Names of parts, reports, setup parts, files and agents are only added. Skip those you do not know; a part you write yourself goes in `except` of `syncProject`, which ignores unknown names.
- An entry of the slot `agents.instructions` keeps `kind` and `name`.
- A renamed option or instruction is followed from its former name.
- An option or host function the installed metalbrain does not know is ignored beside a `host`. Commands reporting on agent files, such as `sync` and `agents check`, warn of it, naming the package to update; the others say nothing.
- A contribution too new to read is left out, naming the package to update, and what it installed stays. `fillReference` then answers `unresolved` for its blocks: leave each as written. This covers what metalbrain reads: a tool collecting the slot `agents.instructions` into its own config decides there whether one too new stops it.
- Project files get no marker that metalbrain did not already write.

A `findGateBypass` that cannot read a command throws an error whose `name` is `ShellSyntaxError`.

### Not promised

- The wording of messages, reports and printed lines, and any error class or name but `ShellSyntaxError`.
- An opened project past a change of its configuration: open it again.
- A new value of an option the installed metalbrain already knows: it is refused, beside a `host` too. State a new option instead.
- Places under `.ai/`: `listFiles` answers them.
- Hook commands in agents' settings: a sync rewrites them.
- A file at the path an `@reference` marker names: a sync and `fillReference` answer its text.
