import { toDraftReference } from "#foundation/references";
import { openDraft } from "#tools/planning/drafts/operations/openDraft.ts";
import { resolveDraftsContext } from "#tools/planning/drafts/operations/resolveDraftsContext.ts";
import { saveDraft } from "#tools/planning/drafts/operations/saveDraft.ts";
import { appendPart } from "#tools/planning/drafts/utils/appendPart.ts";
import { endPart } from "#tools/planning/drafts/utils/endPart.ts";
import { findDraftContract } from "#tools/planning/drafts/utils/findDraftContract.ts";
import { findDraftRepository } from "#tools/planning/drafts/utils/findDraftRepository.ts";
import { findPart } from "#tools/planning/drafts/utils/findPart.ts";
import { readPartNumber } from "#tools/planning/drafts/utils/readPartNumber.ts";
import { resolvePartPlace } from "#tools/planning/drafts/utils/resolvePartPlace.ts";
import { resolveReferenceStem } from "#tools/planning/drafts/utils/resolveReferenceStem.ts";
import type { PartAddress } from "#tools/planning/drafts/types";
import type { PlanningHost } from "#tools/planning/host";

/**
 * Moves a numbered part of the draft of `reference` last into the section `to`
 * names, of the same issue or another.
 */
export async function movePart(
  host: PlanningHost,
  reference: string,
  address: PartAddress,
  to: {
    readonly issue?: string | undefined;
    readonly section?: string | undefined;
  },
): Promise<readonly string[]> {
  const from = resolvePartPlace(address.section);
  const into = resolvePartPlace(to.section ?? address.section);

  const number = readPartNumber(address.number);

  const context = await resolveDraftsContext(host);

  const stem = resolveReferenceStem(reference, context);
  const target = resolveReferenceStem(to.issue ?? reference, context);

  if (stem === target && from.where === into.where) {
    throw new Error(
      `${from.where} ${number} already stands there: pass --to or --section`,
    );
  }

  if (
    findDraftRepository(stem, context) !== findDraftRepository(target, context)
  ) {
    throw new Error(
      `${target} is in another repository than ${stem}: add the part there in that repository's terms, then remove it here`,
    );
  }

  const source = await openDraft(host, stem, context);

  const { text } = findPart(source, from, number);

  const destination = stem === target
    ? source
    : await openDraft(host, target, context);

  const given = appendPart(
    destination,
    findDraftContract(destination.manifest, context.contractNames),
    into,
    text,
  );

  const where = `${into.where} ${given}${stem === target ? "" : ` of ${toDraftReference(target)}`}`;

  endPart(source, from, number, `Moved to ${where}`);

  await saveDraft(host, destination);

  if (destination !== source) {
    await saveDraft(host, source);
  }

  return [
    ...source.lines,
    ...(destination === source ? [] : destination.lines),
    `${stem}: ${from.where} ${number} moved to ${where}`,
  ];
}
