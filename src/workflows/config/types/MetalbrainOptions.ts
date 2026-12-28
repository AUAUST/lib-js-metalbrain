import type { OutputOf } from "@auaust/nexus/options";

import type { DeclaredLabel } from "#tools/github";
import type { metalbrainSchema } from "#workflows/config/config/schemas/metalbrainSchema.ts";

type Options = OutputOf<typeof metalbrainSchema>;

/**
 * Metalbrain's options, each unset one at its default.
 */
export type MetalbrainOptions = Omit<Options, "github"> & {
  readonly github: Omit<Options["github"], "labels"> & {
    readonly labels: Readonly<Record<string, DeclaredLabel>>;
  };
};
