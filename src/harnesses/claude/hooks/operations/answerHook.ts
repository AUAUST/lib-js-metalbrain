import { readHookPayload } from "#harnesses/claude/hooks/operations/readHookPayload.ts";
import { recordHookCall } from "#harnesses/claude/hooks/operations/recordHookCall.ts";
import { toFailOpenOutput } from "#harnesses/claude/hooks/operations/toFailOpenOutput.ts";
import { toHookOutput } from "#harnesses/claude/hooks/utils/toHookOutput.ts";
import {
  isText,
  watchHookExternals,
  type HookContext,
  type HookReply,
} from "#hooks";
import type { ClaudeHost } from "#harnesses/claude/ports";
import type { HookEvent } from "#harnesses/claude/types";

function readReplyText(reply: HookReply): string {
  switch (reply.decision) {
    case "deny": {
      return reply.reason;
    }
    case "context": {
      return reply.context;
    }
    case "notice": {
      return reply.notice;
    }
  }
}

interface HookAnswer {
  readonly output: Readonly<Record<string, unknown>>;
  /**
   * What the output tells, for a reader of text.
   */
  readonly text: string;
}

function addNotice(answer: HookAnswer | undefined, notice: string): HookAnswer {
  const { output = {}, text } = answer ?? {};

  const { systemMessage } = output;

  return {
    output: {
      ...output,
      systemMessage: isText(systemMessage)
        ? `${systemMessage}\n${notice}`
        : notice,
    },
    text: text === undefined ? notice : `${text}\n${notice}`,
  };
}

/**
 * Answers the payload Claude Code writes to standard input, a failing `answer`
 * letting the agent go on, and records what the call took unless that fails.
 * `command` is the hook's command line, named in a failure.
 *
 * @throws {SyntaxError} When the payload is not valid JSON.
 */
export async function answerHook(
  host: Pick<ClaudeHost, "resolveMainWorktree">,
  {
    command,
    event,
    check,
  }: {
    readonly command: readonly string[];
    readonly event: HookEvent;
    readonly check?: string | undefined;
  },
  answer: (
    payload: unknown,
    context: HookContext,
  ) => Promise<HookReply | undefined>,
): Promise<HookAnswer | undefined> {
  const time = Date.now();

  watchHookExternals();

  const payload = await readHookPayload();

  const root = await host.resolveMainWorktree(process.cwd());

  let answered: HookAnswer | undefined;

  let told: string | undefined;

  let outcome: "silent" | "answered" | "failed" = "silent";

  try {
    const reply = await answer(payload, { root, time });

    if (reply !== undefined) {
      outcome = "answered";

      answered = {
        output: toHookOutput(reply, event),
        text: readReplyText(reply),
      };

      told = reply.decision === "notice" ? reply.notice : undefined;
    }
  } catch (error) {
    outcome = "failed";

    const output = toFailOpenOutput(command, error);

    answered = {
      output: { ...output },
      text: output.systemMessage,
    };
  }

  const notice = await recordHookCall(
    root,
    payload,
    {
      event,
      ...(check === undefined ? {} : { check }),
      outcome,
    },
    {
      told,
    },
  ).catch(() => {});

  return notice === undefined ? answered : addNotice(answered, notice);
}
