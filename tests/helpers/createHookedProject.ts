import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { runGit } from "#tests/helpers/runGit.ts";
import { traceExecutable } from "#tests/helpers/traceExecutable.ts";

/**
 * A repository whose config states a small host, with what runs a Claude
 * Code hook in it.
 */
export function createHookedProject() {
  const project = createTemporaryProject({
    "package.json": '{"type":"module"}',
    ".gitignore": "/.ai/stats/\n/trace.jsonl\n",
    ".config/host.mjs": `
      export const host = {
        listBinaryTraps() {
          return [
            {
              words: ["skiff"],
              async load() {
                return (name) => name === "skiff" ? "skiff needs a harbour" : undefined;
              },
            },
          ];
        },
        findGateBypass() {},
        checkStop() {
          return "the gate refuses";
        },
        lintEdit() {
          return "lint says no";
        },
      };
    `,
    ".config/metalbrain.mjs": `
      import { host } from "./host.mjs";

      export default {
        host,
        outputLimit: 10,
        github: { repository: "harbour/boats" },
      };
    `,
    "transcript.jsonl": `${JSON.stringify({
      type: "user",
      message: { role: "user", content: "Sail" },
    })}\n`,
  });

  runGit(project.root, "init", "--quiet");

  return {
    ...project,
    trace(args: readonly string[], payload: object) {
      return traceExecutable(project.root, ["hook", "claude", ...args], {
        cwd: project.root,
        session_id: "session",
        transcript_path: project.resolve("transcript.jsonl"),
        tool_use_id: "call",
        ...payload,
      });
    },
  };
}
