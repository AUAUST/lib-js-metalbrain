import { repositorySource } from "#foundation/references/constants";
import {
  externalWritePrefix,
  unnamedOrigin,
} from "#metalbrain/planning/issues/contract/constants";

const markerPattern = new RegExp(
  String.raw`^> ${RegExp.escape(externalWritePrefix)} (?:${repositorySource}|${unnamedOrigin}):[^\n]*(?:\n+|$)`,
);

export function stripExternalWriteMarker(text: string): string {
  return text.replace(markerPattern, "");
}
