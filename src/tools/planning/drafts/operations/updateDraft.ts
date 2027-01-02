import { safeParse } from "valibot";

import { assemble } from "@auaust/toolkit/array";

import { moveDraft } from "#tools/planning/drafts/operations/moveDraft.ts";
import { openDraft } from "#tools/planning/drafts/operations/openDraft.ts";
import { resolveDraftsContext } from "#tools/planning/drafts/operations/resolveDraftsContext.ts";
import { saveDraft } from "#tools/planning/drafts/operations/saveDraft.ts";
import { canonicalizeManifest } from "#tools/planning/drafts/utils/canonicalizeManifest.ts";
import { createManifestSchema } from "#tools/planning/drafts/utils/createManifestSchema.ts";
import { findDraftRepository } from "#tools/planning/drafts/utils/findDraftRepository.ts";
import { resolveManifestTarget } from "#tools/planning/drafts/utils/resolveManifestTarget.ts";
import { resolveReferenceStem } from "#tools/planning/drafts/utils/resolveReferenceStem.ts";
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

        const value = text.slice(separator + 1).trim();

        if (separator === -1 || value === "") {
          throw new Error(
            `Write a field as \`<name>=<value>\`, not ${text}; --unset empties one`,
          );
        }

        const { name, dataType } = findField(text.slice(0, separator));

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

/**
 * Changes what the draft of `reference` states beside its body: its manifest,
 * and the parent listing it. A published issue changing parent has every draft
 * its publish needs opened beside its parents', each stating why it moved.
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
    lines.push(...(await moveDraft(host, stem, changes, context)));
  }

  return lines;
}
