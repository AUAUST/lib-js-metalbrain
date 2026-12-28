/**
 * Whether the directory at a scratch copy's path is the one recorded: `proven`,
 * `missing`, or `unproven` for a `reason`.
 */
export type ScratchState =
  | { readonly state: "missing" }
  | { readonly state: "proven" }
  | { readonly state: "unproven"; readonly reason: string };
