/**
 * The conditions sync writes into the shell guard's command for a host stating
 * the trap word `skiff`.
 */
const guardConditions = {
  command: {
    commitGate: {
      pattern: String.raw`\bgit\b`,
    },
    shellTraps: {
      words: ["skiff"],
      pattern: (
        String.raw`(?<![\w.-])(?:kill|killall|metalbrain|npm|npx|pkill|sed|timeout)(?![\w./-])|(?<![^\s;&|()` +
        "`" +
        String.raw`])=|\bgit\b|^(?=[\s\S]*\bgh\b)[\s\S]*[iI][sS][sS][uU][eE]`
      ),
    },
    issueWrites: {
      pattern: String.raw`^(?=[\s\S]*\bgh\b)[\s\S]*[iI][sS][sS][uU][eE]`,
    },
  },
  dispatch: {
    isolatedReport: { isolated: true },
    issueDispatch: {},
  },
};

function runs(command: string) {
  return {
    tool_name: "Bash",
    tool_input: { command },
  };
}

/**
 * The shell hooks as sync writes them for the project of `createHookedProject`,
 * and the payloads they read.
 */
export const hookCalls = {
  conditions: guardConditions,
  guard: [
    "PreToolUse",
    "guardToolUse",
    "--when",
    JSON.stringify(guardConditions),
  ],
  limit: ["PostToolUse", "limitOutput", "--limit", "10"],
  runs,
  prints(stdout: string) {
    return {
      ...runs("cat log"),
      tool_response: { stdout, stderr: "" },
    };
  },
} as const;
