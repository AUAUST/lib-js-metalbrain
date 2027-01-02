import { assemble } from "@auaust/toolkit/array";
import { entries } from "@auaust/toolkit/object";

import { listProseLines } from "#foundation/markdown";
import { formatWordCapFinding } from "#project/texts";
import {
  checkBlockersField,
  checkEntrySections,
  checkIssueAudience,
  checkIssueContract,
  findIssueContract,
  listOpenSections,
  measureIssueWrite,
  parseIssueBody,
  type ContractMeaning,
  type ContractNames,
  type IssueAudience,
  type IssueFinding,
} from "#tools/planning/contract";
import type { WordCaps } from "#project/profile";

// A question or planning point leaves no trace once settled, so its number names another.
const usedUpCitationPattern = /\b(?:questions?|planning(?: points?)?)(?:\*\*|\]\([^)]*\))?,? #?\d{1,2}\b/gi;

export function checkDraftBody(
  body: string,
  meaning: ContractMeaning | undefined,
  blockers: readonly string[],
  contractNames: ContractNames,
  wordCaps: WordCaps,
  {
    subIssues,
    complete,
    audience,
  }: {
    subIssues: number;
    complete: boolean;
    audience?: IssueAudience | undefined;
  },
): IssueFinding[] {
  const contract = findIssueContract(meaning);

  const generated = contract?.generated ?? {};

  const parsed = parseIssueBody(body);
  const { sections } = parsed;
  const names = new Set(sections.map(({ name }) => name));

  return assemble(
    checkIssueContract(body, meaning, contractNames, {
      subIssues,
      complete,
      draft: true,
    }),
    audience !== undefined &&
      checkIssueAudience(meaning, parsed, subIssues, audience, contractNames),
    listProseLines(body)
      .flatMap(({ text }) => {
        return text.match(usedUpCitationPattern) ?? [];
      })
      .map((citation) => {
        return {
          rule: "used-up-citation",
          message: `"${citation}" cites a question or planning point by its number, which goes once it is settled: name the decision it awaits by subject.`,
        };
      }),
    checkBlockersField(listOpenSections(parsed), blockers, contractNames),
    meaning !== undefined && checkEntrySections(parsed),
    measureIssueWrite("This issue", "body", body, wordCaps).map(
      (finding): IssueFinding => {
        return {
          rule: "word-cap",
          message: formatWordCapFinding(finding),
          severity: wordCaps.mode === "warn" ? "warning" : undefined,
        };
      },
    ),
    sections
      .filter(({ content }) => content === "")
      .map(({ name }) => {
        return {
          rule: "empty-section",
          message: `**${name}** is empty: fill it or remove it.`,
        };
      }),
    entries(generated)
      .filter(([name]) => names.has(name))
      .map(([name, source]) => {
        return {
          rule: "generated-section",
          message: `**${name}** is generated at publish from ${source}: remove it from the body.`,
        };
      }),
    (contract?.logs ?? [])
      .filter((name) => names.has(name))
      .map((name) => {
        return {
          rule: "log-section",
          message: `**${name}** is a planning log, which publish keeps in a comment on the issue: remove it from the body.`,
        };
      }),
  );
}
