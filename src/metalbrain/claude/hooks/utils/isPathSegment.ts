import { isText } from "#metalbrain/hooks";

const pathSegment = /^[\w\-]+$/v;

/**
 * Whether `value` is a plain file name, safe to name a file after.
 */
export function isPathSegment(value: unknown): value is string {
  return isText(value) && pathSegment.test(value);
}
