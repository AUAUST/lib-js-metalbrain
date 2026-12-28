import {
  externalWriteNotice,
  externalWritePrefix,
  unnamedOrigin,
} from "#tools/planning/contract/constants";

/**
 * The line opening an issue written from another repository, `origin`, or one it
 * may not name when `undefined`.
 */
export function renderExternalWriteMarker(origin: string | undefined): string {
  return `> ${externalWritePrefix} ${origin ?? unnamedOrigin}: ${externalWriteNotice}`;
}
