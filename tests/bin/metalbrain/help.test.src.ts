import { expect, test, vi } from "vitest";

import { CommandUsageError, program, runProgram } from "@auaust/extendo";
import { scenarioOutput } from "@auaust/extendo/scenarios";

import { bindMetalbrain } from "#tests/helpers/bindMetalbrain.ts";

const metalbrain = bindMetalbrain();

test("help of an unknown command in a group names it and the group", async () => {
  vi.spyOn(process.stderr, "write").mockImplementation(() => true);

  const onError = vi.fn();

  await runProgram(program({ root: metalbrain }), {
    output: scenarioOutput(),
    argv: ["node", "metalbrain", "help", "backlog", "nope"],
    onError,
  });

  expect(onError).toHaveBeenCalledWith(
    new CommandUsageError("unknown command 'nope' in 'metalbrain backlog'"),
    expect.anything(),
  );
});

async function readHelp(...path: string[]) {
  const stdout = vi.spyOn(process.stdout, "write").mockReturnValue(true);

  await runProgram(program({ root: metalbrain }), {
    output: scenarioOutput({ detectors: [() => "agent"] }),
    argv: ["node", "metalbrain", "help", ...path],
  });

  const help = stdout.mock.calls.join("");

  stdout.mockRestore();

  return help;
}

test("states each log's own fields under its add", async () => {
  expect(await readHelp("friction")).toMatch(
    /^friction add \[subject\] \[options\] {2}Add an entry and print its ID\.\n(?: {2}.*\n)*? {2}--subject <text>/mu,
  );

  expect(await readHelp("missing")).toMatch(
    /^missing add \[subject\] \[options\] {2}.*\n(?: {2}.*\n)*? {2}--instead <text>/mu,
  );
});

test("leaves the hooks out of the program's help", async () => {
  expect(await readHelp()).not.toMatch(/^hook/mu);
});

test("reads an issue as `show` too", async () => {
  expect(await readHelp("planning", "issue", "show")).toMatch(
    /^planning issue read <ref>/mu,
  );
});
