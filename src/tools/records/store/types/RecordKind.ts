import type { RecordFields } from "#tools/records/store/types/RecordFields.ts";
import type { RecordLocation } from "#tools/records/store/types/RecordLocation.ts";
import type { RecordSearch } from "#tools/records/store/types/RecordSearch.ts";
import type { RecordWaitKind } from "#tools/records/store/types/RecordWaitKind.ts";

/**
 * A record kind's declaration, all the record core needs to store, check,
 * index and count its entries; `WordCap` is the config word cap key bounding
 * an entry's words.
 */
export interface RecordKind<WordCap extends string = string> {
  /**
   * The kind's command group, as in `pnpm metalbrain <name> …`.
   */
  readonly name: string;
  /**
   * The uppercase letters opening each entry ID, unique across kinds.
   */
  readonly namespace: string;
  /**
   * What its entries are for, as help states it.
   */
  readonly purpose: string;
  readonly location: RecordLocation;
  readonly fields: RecordFields;
  /**
   * The most `detail` items an entry may hold across its detail fields.
   */
  readonly detailLimit: number;
  readonly wordCap: WordCap;
  /**
   * The text field `countRecords` counts entries by.
   */
  readonly groupBy?: string;
  /**
   * The text field naming an entry in a few words, which a merge's tap
   * note defaults to.
   */
  readonly title?: string;
  /**
   * The fields searches rank entries on; a kind without it is not searchable.
   */
  readonly search?: RecordSearch;
  /**
   * Whether entries take taps, each recording when the entry mattered again.
   */
  readonly taps?: boolean;
  /**
   * What entries may state they wait on, each name with its meaning.
   */
  readonly waits?: Readonly<Record<string, RecordWaitKind>>;
  /**
   * Whether entries may name others to consider together with them.
   */
  readonly related?: boolean;
  /**
   * The events closing an entry, each name with its meaning; closing one then
   * takes naming its event.
   */
  readonly closing?: Readonly<Record<string, string>>;
  /**
   * Whether an entry weighs only within its group, so that none merges into
   * an entry of another.
   */
  readonly groupsApart?: boolean;
}
