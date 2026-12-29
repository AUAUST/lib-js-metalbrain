import { expect, test } from "vitest";

import { findCommandShell } from "#harnesses/claude/checks/operations/findCommandShell.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";

test("finds the shell Claude Code runs commands in", () => {
  const { root } = createTemporaryProject({ bash: "", zsh: "" });

  function find(chosen?: string, path = root) {
    return findCommandShell({
      CLAUDE_CODE_SHELL: chosen,
      SHELL: `${root}/zsh`,
      PATH: `/missing:${path}`,
    });
  }

  expect(find("bash")).toBe("bash");
  expect(find(`${root}/bash`)).toBe("bash");
  expect(find()).toBe("zsh");
  expect(find("bash", "/missing")).toBe("zsh");
  expect(find("/missing/bash")).toBe("zsh");
  expect(find("fish")).toBe("zsh");
});
