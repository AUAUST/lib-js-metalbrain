---
"@auaust/metalbrain": patch
---

- Add the entry `./hosting/v1`, through which a tool opens a project, installs the setup it lacks, syncs its agent files, all or but the parts the tool writes itself, checks and reports on them, fills its references, and finds related records and disclosures; open it with `createSurfaceOpener` of `@auaust/nexus/surfaces`; the package's README states what it promises
- Change an option metalbrain does not know, top-level or inside another, to be ignored with a warning naming the package to update when the config states a `host`; without one it is still refused
- Fix sync deleting the instructions of a listed package whose contribution, or an entry of it, metalbrain cannot read: they stay as installed until it can
