/**
 * A piece of a parsed text. A `seam` stands where a region's tag held a line of
 * its own, whose surrounding blank lines rendering settles.
 */
export type DocumentNode =
  | { readonly kind: "text"; readonly text: string }
  | { readonly kind: "seam" }
  | { readonly kind: "slot"; readonly name: string }
  | {
      readonly kind: "region";
      readonly name: string;
      readonly inverted: boolean;
      readonly children: readonly DocumentNode[];
    };
