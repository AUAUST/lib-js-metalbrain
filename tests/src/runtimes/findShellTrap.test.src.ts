import { describe, expect, test } from "vitest";

import { findShellTrap } from "#runtimes/operations/findShellTrap.ts";

describe("findShellTrap", () => {
  test.each([
    ["sed -i with a script after it", "sed -i 's/a/b/' x.md", "suffix"],
    ["sed -i with quotes glued to it", "sed -Ei'' 's/a/b/' x.md", "suffix"],
    ["timeout", "timeout 5 pnpm test", "timeout"],
    ["a word starting with =", "[ a == b ]", "command path"],
    [
      "backticks in a metalbrain argument",
      "metalbrain friction add --subject \"`git ls-files`\" --tried 'x' --stopped 'y'",
      "single quotes",
    ],
    [
      "a parameter in a metalbrain argument",
      'metalbrain backlog search "$VAR"',
      "single quotes",
    ],
    [
      "a brace expansion in a metalbrain argument",
      "pnpm exec metalbrain backlog show {a,b}",
      "single quotes",
    ],
    [
      "a substitution after a pnpm option",
      'pnpm -s metalbrain friction add --subject "$(x)"',
      "single quotes",
    ],
    [
      "a substitution after pnpm options around exec",
      'pnpm --silent -C . exec --shell-mode metalbrain backlog search "$(x)"',
      "single quotes",
    ],
    [
      "pkill with options after its pattern",
      'pkill -f "cat" -U $(id -u) -x',
      "more patterns",
    ],
    ["killall by path", "/usr/bin/killall node", "every process"],
    ["pkill in a substitution", 'echo "$(pkill node)"', "every process"],
    ["npx", "npx prettier --check x.md", "pnpm exec <bin>"],
    ["npm after another command", "cd x && npm run build", "pnpm <script>"],
    ["kill of every process", "kill -9 -1", "PID"],
    ["kill of a process group", "kill -s TERM -- -4242", "PID"],
    ["kill of what pgrep finds", "kill $(pgrep -f vitest)", "PID"],
    ["kill of an unassigned variable", "kill -9 $PIDS", "pid=$!"],
    ["kill of the parent process", "kill $PPID", "pid=$!"],
    [
      "kill of a variable holding what pgrep finds",
      'pids=$(pgrep node); kill "$pids"',
      "pid=$!",
    ],
    [
      "kill of a variable also assigned otherwise",
      'pid=$(cat x.pid); sleep 9 & pid=$!; kill "$pid"',
      "pid=$!",
    ],
    [
      "kill in a loop over found processes",
      "pgrep node | while read -r p; do kill $p; done",
      "pid=$!",
    ],
    ["kill with a signal the shell splits", "kill -$signal $!", "split"],
    ["kill in a split variable", 'c="kill -9 -1"; $c', "PID"],
    [
      "pkill in a split loop word",
      'for c in "pkill node"; do $c; done',
      "every",
    ],
    ["xargs kill", "pgrep node | xargs kill -9", "pid=$!"],
    [
      "xargs with options",
      "lsof -ti :3000 | xargs -0rn 1 -I{} -P4 /bin/kill {}",
      "pid=$!",
    ],
    ["xargs pkill", "xargs pkill < names", "pid=$!"],
    ["xargs killall", "echo node | xargs killall", "pid=$!"],
  ])("refuses %s", (_case, command, fix) => {
    expect(findShellTrap(command)).toContain(fix);

    if (fix !== "command path") {
      expect(findShellTrap(command, { shell: "bash" })).toContain(fix);
    }
  });

  test.each([
    ["pnpm", "pnpm test"],
    ["a path and an argument naming npm", "ls ~/.npm npm/npx.md"],
    ["an unquoted glob", "ls src/*.ts"],
    ["the test command", "[ -f x ] && echo ok"],
    ["a glob beside an expansion", 'eslint "$dir"/a?.ts'],
    ["sed -i with the empty suffix", "sed -i '' 's/a/b/' x.md"],
    ["timeout as an argument", "pnpm vitest --timeout 5"],
    ["a lone =", "[ a = b ]"],
    ["= inside a word", "git log --format=%H"],
    [
      "a single-quoted metalbrain argument",
      "metalbrain friction search '$(rm -rf x)'",
    ],
    [
      "an ANSI-C quoted metalbrain argument",
      "pnpm metalbrain friction search $'it\\'s `x`'",
    ],
    [
      "a loop word in a metalbrain argument",
      'for n in a b; do pnpm metalbrain backlog show "$n"; done',
    ],
    ["an expansion outside metalbrain", 'gh issue view "$n"'],
    ["kill of a started process", "sleep 9 & kill $!"],
    [
      "kill of a variable holding a started process",
      'sleep 9 & pid=$!; sleep 1; kill -TERM "$pid" 2>/dev/null; kill -9 ${pid}',
    ],
    [
      "kill in a function of a process started later",
      'stop() { local code=$?; kill "$pid"; }; pid=; trap stop EXIT; sleep 9 & pid="$!"',
    ],
    ["kill with a variable signal", 'sleep 9 & kill -"$signal" $!'],
    ["a split variable without a trap", 'c="git log"; $c -1'],
    ["xargs searching for kill", "ls | xargs -n 1 grep kill"],
    ["kill of numbered processes", "kill -9 4242 4243"],
    ["kill of a job", "kill -s INT %1"],
    ["kill listing signals", "kill -l"],
    ["pgrep alone", "pgrep -f vitest"],
  ])("passes %s", (_case, command) => {
    expect(findShellTrap(command)).toBeUndefined();
  });

  test("passes in Bash a word only zsh expands, not what it hides", () => {
    expect(findShellTrap("[ a == b ]", { shell: "bash" })).toBeUndefined();

    expect(
      findShellTrap("[ a == b ]; kill -9 -1", { shell: "bash" }),
    ).toContain("PID");
  });

  test("refuses a command it cannot read", () => {
    expect(findShellTrap("echo ${(f)x}")).toContain("rewrite it in POSIX sh");
  });
});
