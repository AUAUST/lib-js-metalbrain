import { getMissingDefaultRules } from "#instructions/operations/getMissingDefaultRules.ts";
import { listReferenceFiles } from "#instructions/operations/listReferenceFiles.ts";
import { listMentionedFiles } from "#instructions/utils/listMentionedFiles.ts";
import { listReferenceBlocks } from "#instructions/utils/listReferenceBlocks.ts";
import type { FragmentRenderer } from "#instructions/ports";
import type { InstructionRegistry } from "#instructions/types";
import type { Filesystem } from "#project/files";
import type { CitationPolicy } from "#project/texts";
import type { File, Globs } from "#types";

type FileCitations = Pick<CitationPolicy, "findUncitablePaths">;

/**
 * The files `body` names that `filesystem` lacks, but those `citations`
 * finds uncitable.
 */
async function listRequiredAbsent(
  body: string,
  filesystem: Filesystem,
  citations: FileCitations | undefined,
): Promise<readonly File[]> {
  const absent: File[] = [];

  for (const path of listMentionedFiles(body)) {
    if (!(await filesystem.exists(path))) {
      absent.push(path);
    }
  }

  const uncitable = new Set(await citations?.findUncitablePaths(absent));

  return absent.filter((path) => !uncitable.has(path));
}

/**
 * The project files the filled `@reference` blocks of the instruction files name
 * and the project lacks, once per reference, each default rule with the command
 * installing it; never one `citations` finds uncitable.
 */
export async function findMissingFragmentFiles({
  filesystem,
  instructions,
  renderer,
  instructionFiles,
  addRuleCommand,
  citations,
}: {
  filesystem: Filesystem;
  instructions: InstructionRegistry;
  renderer: FragmentRenderer;
  instructionFiles: Globs;
  /**
   * The host's command installing a rule, given its name.
   */
  addRuleCommand: string;
  /**
   * What tells the files a checkout may lack, such as those a run writes; without
   * it, every named file must exist.
   */
  citations?: FileCitations;
}): Promise<string[]> {
  const violations = new Map<string, Map<File, File>>();

  for (const file of await listReferenceFiles({
    filesystem,
    instructionFiles,
  })) {
    const content = (await filesystem.read(file)) ?? "";

    for (const { reference, body } of listReferenceBlocks(content)) {
      const missing = violations.get(reference) ?? new Map<File, File>();

      for (const path of await listRequiredAbsent(
        body,
        filesystem,
        citations,
      )) {
        if (!missing.has(path)) {
          missing.set(path, file);
        }
      }

      if (missing.size > 0) {
        violations.set(reference, missing);
      }
    }
  }

  if (violations.size === 0) {
    return [];
  }

  const missingRules = await getMissingDefaultRules({
    filesystem,
    instructions,
    renderer,
  });

  const rules = new Map(
    missingRules.map(({ file, name }) => {
      return [file, name];
    }),
  );

  function describeMissing(path: File) {
    const rule = rules.get(path);

    return rule === undefined
      ? path
      : `${path}, the default rule ${addRuleCommand} ${rule} installs`;
  }

  return [...violations].flatMap(([reference, missing]) => {
    return [...missing].map(([path, file]) => {
      return `${reference} (in ${file}): ${describeMissing(path)}`;
    });
  });
}
