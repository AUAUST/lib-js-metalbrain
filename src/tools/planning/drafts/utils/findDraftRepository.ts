import { parseStem } from "#foundation/references";
import {
  resolveStem,
  resolveStemRepository,
  type StemContext,
} from "#tools/planning/reads";

export function findDraftRepository(
  stem: string,
  context: StemContext,
): string {
  const parsed = parseStem(stem);

  return parsed === undefined
    ? resolveStemRepository(undefined, stem, context).repository
    : resolveStem(parsed, context).repository;
}
