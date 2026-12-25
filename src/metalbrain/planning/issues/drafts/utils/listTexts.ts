import { isArray, isPlainObject, isString } from "@auaust/toolkit";

/**
 * Every text `value` holds, at any depth.
 */
export function listTexts(value: unknown): readonly string[] {
  if (isString(value)) {
    return [value];
  }

  if (isArray(value)) {
    return value.flatMap(listTexts);
  }

  return isPlainObject(value) ? Object.values(value).flatMap(listTexts) : [];
}
