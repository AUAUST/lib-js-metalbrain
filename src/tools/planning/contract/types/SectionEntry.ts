/**
 * A top-level entry of an issue section, `number` only in an ordered list, and
 * `ending` what its struck text makes it: a note standing for a removed entry,
 * a disproven entry followed by its finding, or a form neither is.
 */
export interface SectionEntry {
  readonly group: string | undefined;
  readonly number: number | undefined;
  readonly start: number;
  readonly end: number;
  readonly text: string;
  readonly ending:
    | { readonly kind: "note" }
    | { readonly kind: "disproven"; readonly finding: string }
    | { readonly kind: "invalid" }
    | undefined;
}
