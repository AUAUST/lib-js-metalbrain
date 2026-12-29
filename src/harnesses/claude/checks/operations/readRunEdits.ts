import { realpath } from "node:fs/promises";

import { looseObject, optional, parse, string } from "valibot";

import { isString } from "@auaust/toolkit";

import {
  isMissingError,
  readTextFile,
  resolveWithin,
} from "#foundation/filesystem";
import { parseJson } from "#foundation/json";
import { callsExtension } from "#harnesses/claude/hooks/constants";
import { statsDirectory } from "#hooks";
import type { Directory, File } from "#types";

const shellTool = "Bash";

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

/**
 * What the calls of `run` logged under `root` tell of the files it changed.
 */
export async function readRunEdits(
  root: Directory,
  run: { readonly session: string; readonly agent: string },
): Promise<{
  /**
   * The real paths of the files its edit tools wrote, those left.
   */
  readonly edited: ReadonlySet<File>;
  /**
   * Whether it ran shell commands, whose changes the log does not tell.
   */
  readonly ranCommands: boolean;
}> {
  const log = resolveWithin(
    root,
    statsDirectory,
    run.session,
    `${run.agent}${callsExtension}`,
  );

  const content = await readTextFile(log);

  const calls = (content ?? "")
    .split("\n")
    .filter((line) => line !== "")
    .map((line) => parse(callSchema, parseJson(line, log)));

  const paths = calls
    .filter(({ tool }) => editTools.has(tool))
    .map(({ path }) => path)
    .filter(isString);

  const edited = await Promise.all(paths.map(resolveRealPath));

  return {
    edited: new Set(edited.filter(isString)),
    ranCommands: calls.some(({ tool }) => tool === shellTool),
  };
}
