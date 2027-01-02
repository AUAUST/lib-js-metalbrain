import { safeParse } from "valibot";
import { isSeq } from "yaml";

import { assemble } from "@auaust/toolkit/array";

import { parseStem } from "#foundation/references";
import { createGithubClient } from "#tools/github";
import { fetchIssue } from "#tools/planning/contract";
import { openDraft } from "#tools/planning/drafts/operations/openDraft.ts";
import { readLocalDrafts } from "#tools/planning/drafts/operations/readLocalDrafts.ts";
import { resolveDraftsContext } from "#tools/planning/drafts/operations/resolveDraftsContext.ts";
import { saveDraft } from "#tools/planning/drafts/operations/saveDraft.ts";
import { canonicalizeManifest } from "#tools/planning/drafts/utils/canonicalizeManifest.ts";
import { createManifestSchema } from "#tools/planning/drafts/utils/createManifestSchema.ts";
import { findDraftContract } from "#tools/planning/drafts/utils/findDraftContract.ts";
import { findDraftRepository } from "#tools/planning/drafts/utils/findDraftRepository.ts";
import { findSubIssue } from "#tools/planning/drafts/utils/findSubIssue.ts";
import { insertSubIssue } from "#tools/planning/drafts/utils/insertSubIssue.ts";
import { removeSubIssue } from "#tools/planning/drafts/utils/removeSubIssue.ts";
import { resolveManifestTarget } from "#tools/planning/drafts/utils/resolveManifestTarget.ts";
import { resolveReferenceStem } from "#tools/planning/drafts/utils/resolveReferenceStem.ts";
import { toLocalStem } from "#tools/planning/drafts/utils/toLocalStem.ts";
import { locateDraft, resolveStem } from "#tools/planning/reads";
import type {
  DraftChanges,
  DraftsContext,
  OpenedDraft,
} from "#tools/planning/drafts/types";
import type { PlanningHost } from "#tools/planning/host";

const unsettable = new Set(["labels", "blockedBy"]);

/**
 * The values `changes` give the manifest, by key, read as the repository's
 * fields take them.
 */
function listManifestChanges(
  { title, labels, fields, blockedBy, state, unset }: DraftChanges,
  repository: string,
  type: unknown,
  { snapshot }: DraftsContext,
): ReadonlyMap<string, unknown> {
  const known = resolveManifestTarget(snapshot, repository).types.find(
    ({ name }) => name === type,
  )?.fields;

  function findField(name: string) {
    const field = known?.find((candidate) => {
      return candidate.name.toLowerCase() === name.trim().toLowerCase();
    });

    if (field === undefined) {
      throw new Error(
        `No field ${name.trim()}: its type has ${
          known
            ?.map((candidate) => {
              return candidate.name;
            })
            .join(", ") || "none"
        }`,
      );
    }

    return field;
  }

  return new Map<string, unknown>(
    assemble(
      title !== undefined && [["title", title] as const],
      labels !== undefined && [["labels", labels] as const],
      blockedBy !== undefined && [["blockedBy", blockedBy] as const],
      state !== undefined && [["state", state] as const],
      fields.map((text) => {
        const separator = text.indexOf("=");

        if (separator === -1) {
          throw new Error(`Write a field as \`<name>=<value>\`, not ${text}`);
        }

        const { name, dataType } = findField(text.slice(0, separator));

        const value = text.slice(separator + 1).trim();

        return [
          name,
          dataType === "multi_select"
            ? value.split(",").map((option) => option.trim())
            : dataType === "number"
              ? Number(value)
              : value,
        ] as const;
      }),
      unset.map((key) => {
        if (unsettable.has(key)) {
          return [key, []] as const;
        }

        const { name, dataType } = findField(key);

        return [name, dataType === "multi_select" ? [] : null] as const;
      }),
    ),
  );
}

function checkChanges(
  { stem, manifest }: OpenedDraft,
  changed: ReadonlyMap<string, unknown>,
  repository: string,
  { snapshot, contractNames }: DraftsContext,
) {
  const { issues } = safeParse(
    createManifestSchema(snapshot, repository, contractNames),
    manifest.toJS(),
  );

  const messages = (issues ?? [])
    .filter(({ path }) => changed.has(String(path?.[0].key)))
    .map(({ path, message }) => {
      return `${stem}: ${String(path?.[0].key)}: ${message}`;
    });

  if (messages.length > 0) {
    throw new Error(messages.join("\n"));
  }
}

async function findParentStem(
  host: PlanningHost,
  stem: string,
  context: DraftsContext,
) {
  const drafts = await readLocalDrafts(host.workspace.filesystem);

  for (const [parent, draft] of drafts) {
    const subIssues = draft?.manifest.get("subIssues", true);

    if (
      isSeq(subIssues) &&
      findSubIssue(subIssues.items, stem, context) !== -1
    ) {
      return parent;
    }
  }

  const parsed = parseStem(stem);

  if (parsed?.kind !== "issue") {
    return;
  }

  const { parent } = await fetchIssue(
    {
      repository: resolveStem(parsed, context).repository,
      client: await createGithubClient(),
      contractNames: context.contractNames,
    },
    parsed.number,
  );

  const held = parent && toLocalStem(parent, context);

  return held === undefined || drafts.has(held) ? undefined : held;
}

async function moveUnder(
  host: PlanningHost,
  stem: string,
  { parent, after, why }: DraftChanges,
  context: DraftsContext,
) {
  const target = parent === undefined || parent === "none"
    ? undefined
    : resolveReferenceStem(parent, context);

  const current = await findParentStem(host, stem, context);

  if (target === undefined && current === undefined) {
    throw new Error(`${stem} has no parent`);
  }

  const old = current === undefined
    ? undefined
    : await openDraft(host, current, context);

  const entry = old && removeSubIssue(old.manifest, stem, context);

  if (old !== undefined && why !== undefined && current !== target) {
    old.manifest.set("resplit", why);
  }

  const next = target === undefined || target === current
    ? old
    : await openDraft(host, target, context);

  if (next !== undefined && target !== undefined) {
    insertSubIssue(next, stem, { after, entry }, context);
  }

  const changed = [...new Set([old, next])].filter((draft) => {
    return draft !== undefined;
  });

  for (const draft of changed) {
    await saveDraft(host, draft);
  }

  const fills = (
    next !== undefined &&
    target !== undefined &&
    entry === undefined &&
    findDraftContract(next.manifest, context.contractNames)?.subIssues ===
      "roadmap"
  );

  return assemble(
    changed.flatMap(({ lines }) => lines),
    [
      target === undefined
        ? `${stem}: taken out of ${current ?? ""}`
        : `${stem}: listed in ${target}`,
    ],
    fills && [`${target}: write the gist of ${stem} in ${locateDraft(target)}`],
    changed.length > 1 && [
      `Publish ${changed.map((draft) => draft.stem).join(" and ")} together`,
    ],
  );
}

/**
 * Changes what the draft of `reference` states beside its body: its manifest,
 * and the parent listing it, whose drafts it opens instead of the issue's own.
 */
export async function updateDraft(
  host: PlanningHost,
  reference: string,
  changes: DraftChanges,
): Promise<readonly string[]> {
  const {
    title,
    labels,
    fields,
    blockedBy,
    state,
    parent,
    after,
    unset,
  } = changes;

  if (after !== undefined && parent === undefined) {
    throw new Error("--after places it under --parent: pass --parent too");
  }

  const states = [title, labels, blockedBy, state].some((value) => {
    return value !== undefined;
  });

  const edits = states || fields.length > 0 || unset.length > 0;

  if (!edits && parent === undefined) {
    throw new Error("Nothing to change: pass an option naming what");
  }

  const context = await resolveDraftsContext(host);

  const stem = resolveReferenceStem(reference, context);

  const lines: string[] = [];

  if (edits) {
    const draft = await openDraft(host, stem, context);

    const repository = findDraftRepository(stem, context);

    const changed = listManifestChanges(
      changes,
      repository,
      draft.manifest.get("type"),
      context,
    );

    for (const [key, value] of changed) {
      draft.manifest.set(key, draft.manifest.createNode(value));
    }

    canonicalizeManifest(draft.manifest, repository, context);

    checkChanges(draft, changed, repository, context);

    await saveDraft(host, draft);

    lines.push(
      ...draft.lines,
      `${stem}: ${[...changed.keys()].join(", ")} set`,
    );
  }

  if (parent !== undefined) {
    lines.push(...(await moveUnder(host, stem, changes, context)));
  }

  return lines;
}
