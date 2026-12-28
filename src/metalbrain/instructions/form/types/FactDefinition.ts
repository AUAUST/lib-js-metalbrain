import type { EntryShape } from "@auaust/nexus/extensions";

import type { FactDeclaration } from "#metalbrain/profile";

interface Holding<Holds extends FactDeclaration["holds"], Value> extends Pick<
  EntryShape,
  "formerNames"
> {
  readonly kind: "fact";
  readonly name: string;
  readonly holds: Holds;
  /**
   * What the fact tells of a project, for whoever states it.
   */
  readonly description: string;
  /**
   * What it holds in a project stating nothing; a fact without one may
   * be left unstated.
   */
  readonly default?: Value | undefined;
}

/**
 * A fact a package's instructions ask of the project they install in, which
 * states it under `facts` in its config.
 */
export type FactDefinition =
  | Holding<"text", string>
  | Holding<"texts" | "paths" | "globs", readonly string[]>;
