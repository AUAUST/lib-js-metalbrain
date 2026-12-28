import { realpath } from "node:fs/promises";
import { join } from "node:path";

import { looseObject, optional, parse, string } from "valibot";

import { isString } from "@auaust/toolkit";

import { parseJson } from "#foundation/json";
import { listCallChanges } from "#metalbrain/claude/checks/operations/listCallChanges.ts";
import { readShellCalls } from "#metalbrain/claude/checks/operations/readShellCalls.ts";
import { resolveShellCalls } from "#metalbrain/claude/checks/utils/resolveShellCalls.ts";
import { callsExtension } from "#metalbrain/claude/hooks/constants";
import { isMissingError, readTextFile, resolveWithin } from "#metalbrain/files";
import { statsDirectory } from "#metalbrain/hooks";
import type { ClaudeHost } from "#metalbrain/claude/ports";
import type { Directory, File, Files } from "#types";

const editTools: ReadonlySet<string> = new Set([
  "Edit",
  "MultiEdit",
  "Write",
  "NotebookEdit",
]);

const callSchema = looseObject({
  tool: string(),
  path: optional(string()),
});

async function resolveRealPath(path: File): Promise<File | undefined> {
  try {
    return await realpath(path);
  } catch (error) {
    if (isMissingError(error)) {
      return;
    }

    throw error;
  }
}

async function listEditedFiles(log: File): Promise<Files> {
  const content = await readTextFile(log);

  const lines = (content ?? "").split("\n").filter((line) => line !== "");

  return lines
    .map((line) => parse(callSchema, parseJson(line, log)))
    .filter(({ tool }) => editTools.has(tool))
    .map(({ path }) => path)
    .filter(isString);
}

/**
 * The absolute paths of the uncommitted files of `checkout` that `run` changed
 * itself, from the edits and shell calls recorded under `root`.
 *
 * @throws {Error} When git fails.
 */
export async function listRunFiles(
  host: ClaudeHost,
  root: Directory,
  run: { readonly session: string; readonly agent: string },
  checkout: Directory,
): Promise<Files> {
  const [uncommitted, edited, calls] = await Promise.all([
    host.stampChanges(checkout),
    listEditedFiles(
      resolveWithin(
        root,
        statsDirectory,
        run.session,
        `${run.agent}${callsExtension}`,
      ),
    ),
    readShellCalls(resolveShellCalls(root, run)),
  ]);

  const changes = await Promise.all(
    calls.map(async ({ call }) => {
      return call.checkout === checkout ? listCallChanges(host, call) : [];
    }),
  );

  const changed = new Set(changes.flat());

  const edits = new Set(await Promise.all(edited.map(resolveRealPath)));

  const realCheckout = await realpath(checkout);

  return Object.keys(uncommitted)
    .filter((file) => {
      return changed.has(file) || edits.has(join(realCheckout, file));
    })
    .map((file) => join(checkout, file));
}
