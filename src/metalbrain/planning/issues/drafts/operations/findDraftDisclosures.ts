import { isArray, isNumber, isPlainObject, isString } from "@auaust/toolkit";

import {
  parseStem,
  parseWorkReference,
  type RepositoryMention,
} from "#foundation/references";
import { textReferenceSource } from "#foundation/references/constants";
import { describeThrown } from "#foundation/thrown";
import { isExternalWrite } from "#metalbrain/planning/issues/drafts/utils/isExternalWrite.ts";
import { listTexts } from "#metalbrain/planning/issues/drafts/utils/listTexts.ts";
import { resolveStem } from "#metalbrain/planning/issues/reads";
import type {
  Draft,
  DraftsContext,
} from "#metalbrain/planning/issues/drafts/types";
import type { DisclosurePolicy } from "#metalbrain/records";

function resolveMention(
  reference: string,
  context: DraftsContext,
): RepositoryMention | undefined {
  const parsed = parseWorkReference(reference);

  if (parsed === undefined) {
    return;
  }

  try {
    return {
      reference,
      repository: resolveStem(parsed, context).repository,
    };
  } catch {
    return;
  }
}

/**
 * The references the relation `key` of an unvalidated `manifest` lists.
 */
function readReferences(
  manifest: unknown,
  key: "blockedBy" | "subIssues",
): readonly string[] {
  const listed = isPlainObject(manifest) ? manifest[key] : undefined;

  return (isArray(listed) ? listed : [])
    .map((entry) => {
      return isPlainObject(entry) ? entry["ref"] : entry;
    })
    .filter((entry) => {
      return isString(entry) || isNumber(entry);
    })
    .map(String);
}

async function findOriginRefusal(
  disclosure: DisclosurePolicy,
  repository: string,
) {
  try {
    await disclosure.nameOrigin(repository);
  } catch (error) {
    return `the draft: ${describeThrown(error)}`;
  }
}

/**
 * Why `disclosure` refuses publishing the draft `stem`: what its manifest and
 * body reference, itself as the parent of its sub-issues, or the origin of a
 * draft for another repository. A reference naming nothing known is left to
 * the check of references.
 */
export async function findDraftDisclosures(
  stem: string,
  { body, manifest }: Draft,
  context: DraftsContext,
  disclosure: DisclosurePolicy,
): Promise<readonly string[]> {
  const parsed = parseStem(stem);

  const repository = parsed === undefined
    ? context.repository
    : resolveStem(parsed, context).repository;

  if (repository === undefined) {
    return [];
  }

  const value: unknown = manifest.toJS();

  const texts = [body, ...listTexts(value)];

  const listed = readReferences(value, "subIssues");

  const drafts = [
    ...listed,
    ...readReferences(value, "blockedBy"),
    ...texts.flatMap((text) => {
      return [...text.matchAll(new RegExp(textReferenceSource, "g"))].map(
        ([match]) => match,
      );
    }),
  ]
    .filter((reference) => parseWorkReference(reference)?.kind === "draft")
    .map((reference) => resolveMention(reference, context));

  const refusals = [
    await disclosure.findRefusal(
      "the draft",
      { text: texts.join("\n"), links: drafts.filter(isMention) },
      repository,
    ),
  ];

  const children = listed
    .map((reference) => resolveMention(reference, context))
    .filter(isMention);

  for (const child of children) {
    refusals.push(
      await disclosure.findRefusal(
        `the parent of \`${child.reference}\``,
        { links: [{ reference: repository, repository }] },
        child.repository,
      ),
    );
  }

  if (isExternalWrite(repository, context.repository)) {
    refusals.push(await findOriginRefusal(disclosure, repository));
  }

  return refusals.filter((refusal) => refusal !== undefined);
}

function isMention(
  mention: RepositoryMention | undefined,
): mention is RepositoryMention {
  return mention !== undefined;
}
