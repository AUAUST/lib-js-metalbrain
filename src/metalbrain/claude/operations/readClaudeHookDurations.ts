import { readFile } from "node:fs/promises";

import {
  parseTranscriptLine,
  resolveTranscript,
} from "#metalbrain/claude/hooks";
import {
  isFiniteNumber,
  isMissingFile,
  isRecord,
  isText,
  mainAgent,
  type HookCall,
} from "#metalbrain/hooks";
import type { File } from "#types";

interface HookDuration {
  readonly toolUse: string;
  readonly command: string;
  readonly duration: number;
}

// @debt reads the hook entries of Claude's transcripts, whose format Claude does not document as a contract
async function readDurations(
  transcript: File,
): Promise<readonly HookDuration[]> {
  const text = await readFile(transcript, "utf-8").catch((error: unknown) => {
    if (isMissingFile(error)) {
      return "";
    }

    throw error;
  });

  return text.split("\n").flatMap((line) => {
    if (!line.includes('"durationMs"')) {
      return [];
    }

    const entry = parseTranscriptLine(line);

    const attachment = isRecord(entry) ? entry.attachment : undefined;

    if (!isRecord(attachment)) {
      return [];
    }

    const { toolUseID: toolUse, command, durationMs: duration } = attachment;

    return isText(toolUse) && isText(command) && isFiniteNumber(duration)
      ? {
          toolUse,
          command,
          duration,
        }
      : [];
  });
}

/**
 * How long Claude Code waited for each of `calls`, in milliseconds, for those
 * its transcripts tell.
 */
export async function readClaudeHookDurations<
  Call extends HookCall & { readonly agent: string },
>(calls: readonly Call[]): Promise<ReadonlyMap<Call, number>> {
  const transcripts = new Set(
    calls.flatMap(({ transcript, agent }) => {
      return transcript === undefined
        ? []
        : resolveTranscript({
            transcript,
            ...(agent === mainAgent ? {} : { agent }),
          });
    }),
  );

  const read = await Promise.all([...transcripts].map(readDurations));

  const durations = Map.groupBy(read.flat(), ({ toolUse }) => toolUse);

  return new Map(
    calls.flatMap((call) => {
      const { check, toolUse } = call;

      const found = check === undefined || toolUse === undefined
        ? undefined
        : durations.get(toolUse)?.find(({ command }) => {
            return command.includes("hook claude ") && command.includes(check);
          });

      return found === undefined ? [] : [[call, found.duration] as const];
    }),
  );
}
