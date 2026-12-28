/**
 * A piece of a rendered text: written as is, filling a slot, or a seam. A filling
 * whose lines are `items` repeats the list marker its slot follows.
 */
export type DocumentPiece =
  | { readonly kind: "text"; readonly text: string }
  | { readonly kind: "seam" }
  | { readonly kind: "fill"; readonly text: string; readonly items: boolean };
