/**
 * A list of a section: where it stands in its source, and its entries by number,
 * or by place when it has none.
 */
export interface PartList {
  readonly where: string;
  readonly start: number;
  readonly end: number;
  readonly numbered: boolean;
  readonly loose: boolean;
  readonly parts: readonly {
    readonly key: number;
    readonly source: string;
  }[];
}
