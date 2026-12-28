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
  guard: ["PreToolUse", "guardToolUse", "--words", "skiff"],
  limit: ["PostToolUse", "limitOutput", "--limit", "10"],
  runs,
  prints(stdout: string) {
    return {
      ...runs("cat log"),
      tool_response: { stdout, stderr: "" },
    };
  },
} as const;
