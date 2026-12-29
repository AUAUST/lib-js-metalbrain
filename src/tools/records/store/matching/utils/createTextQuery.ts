import { filterMap, toSortedBy } from "@auaust/toolkit/array";

import {
  stopwords,
  textQueryFrequencyLimit,
  textQueryLeafLimit,
} from "#tools/records/store/matching/constants";
import { createLiteralLeaf } from "#tools/records/store/matching/utils/createLiteralLeaf.ts";
import { matchTiered } from "#tools/records/store/matching/utils/matchTiered.ts";
import { prepareText } from "#tools/records/store/matching/utils/prepareText.ts";
import { weighLeaf } from "#tools/records/store/matching/utils/weighLeaf.ts";
import type {
  Matcher,
  PreparedDocuments,
  QueryNode,
} from "#tools/records/store/matching/types";

const backtickSpan = /`([^`]*)`/gu;
const whitespace = /\s+/u;
const identifierMark = /[/._\-#]/u;
const sentencePunctuation = /^[("'[{]+|[)"'\]},.;:!?]+$/gu;
const minimumWordLength = 3;

function listTerms(token: string) {
  return prepareText(token)
    .words.filter(({ value }) => {
      return value.length >= minimumWordLength && !stopwords.has(value);
    })
    .map(({ value }) => createLiteralLeaf("term", value));
}

/**
 * Raw `text`'s leaves: backtick spans and tokens holding `/`, `.`, `_`, `-`
 * or `#` as phrases, other words as terms, but stopwords and words under
 * three characters.
 */
function listLeaves(text: string) {
  const spans = Array.from(text.matchAll(backtickSpan), (match) => {
    return match[1] ?? "";
  });

  const tokens = text
    .replaceAll(backtickSpan, " ")
    .split(whitespace)
    .map((token) => {
      return token.replaceAll(sentencePunctuation, "");
    });

  const words = tokens.flatMap((token) => {
    return identifierMark.test(token)
      ? createLiteralLeaf("phrase", token)
      : listTerms(token);
  });

  const leaves = [
    ...spans.map((span) => createLiteralLeaf("phrase", span)),
    ...words,
  ].filter((leaf) => leaf != null);

  const seen = new Set<string>();

  return leaves.filter(({ kind, value }) => {
    const key = `${kind}:${value}`;

    if (seen.has(key)) {
      return false;
    }

    seen.add(key);

    return true;
  });
}

/**
 * Queries raw `text`, never parsed as query syntax: its twelve heaviest
 * leaves found in at most half the documents, under an `any` needing two,
 * or one when alone.
 */
export function createTextQuery<Document>(
  text: string,
  prepared: PreparedDocuments<Document>,
  matcher: Matcher = matchTiered,
): QueryNode {
  const limit = prepared.documents.length * textQueryFrequencyLimit;

  // @debt the leaves weighed here are weighed again when the caller ranks the query over the same documents; a weight cache per prepared documents and matcher would match each leaf once
  const weighed = filterMap(listLeaves(text), (leaf) => {
    const { weight, frequency } = weighLeaf(prepared, leaf, matcher);

    return frequency > limit ? undefined : { leaf, weight };
  });

  const children = toSortedBy(
    weighed,
    "weight",
    (left, right) => {
      return left - right;
    },
    { reverse: true },
  )
    .slice(0, textQueryLeafLimit)
    .map(({ leaf }) => {
      return leaf;
    });

  return {
    kind: "any",
    children,
    min: children.length === 1 ? 1 : 2,
  };
}
