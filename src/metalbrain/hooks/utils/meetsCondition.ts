import type { HookEvents } from "#metalbrain/hooks/types";

function holdsWord(command: string, words: readonly string[]): boolean {
  if (words.length === 0) {
    return false;
  }

  const alternatives = words.map((word) => RegExp.escape(word)).join("|");

  return new RegExp(String.raw`(?<![\w.-])(?:${alternatives})(?![\w./-])`).test(
    command,
  );
}

const matchers: {
  readonly [Event in keyof HookEvents]: (
    moment: HookEvents[Event]["moment"],
    when: HookEvents[Event]["when"],
  ) => boolean;
} = {
  command({ command }, { words, pattern }) {
    return (
      (words === undefined && pattern === undefined) ||
      (words !== undefined && holdsWord(command, words)) ||
      (pattern !== undefined && new RegExp(pattern).test(command))
    );
  },
  dispatch({ isolated }, when) {
    return when.isolated === undefined || when.isolated === isolated;
  },
  edit({ files }, { endings }) {
    return (
      endings === undefined ||
      files.some((file) => endings.some((ending) => file.endsWith(ending)))
    );
  },
  stop() {
    return true;
  },
};

/**
 * Whether an answer applying `when` answers this `moment` of `event`; one stating
 * no condition always does.
 */
export function meetsCondition<Event extends keyof HookEvents>(
  event: Event,
  moment: HookEvents[Event]["moment"],
  when: HookEvents[Event]["when"] = {},
): boolean {
  return matchers[event](moment, when);
}
