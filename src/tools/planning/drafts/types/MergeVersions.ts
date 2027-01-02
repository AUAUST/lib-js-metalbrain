/**
 * What a merge compares: as claimed, as GitHub holds it now, as drafted.
 */
export interface MergeVersions<Value> {
  readonly base: Value;
  readonly remote: Value;
  readonly local: Value;
}
