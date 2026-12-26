import { describe, expect, test } from "vitest";

import { createDisclosurePolicy } from "#metalbrain/commands";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { loadOwnSource } from "#tests/helpers/loadOwnSource.ts";

const registered = {
  lib: { repository: "acme/lib", visibility: "public" },
  kit: { repository: "acme/kit", visibility: "public" },
  app: { repository: "acme/app", visibility: "private" },
  guest: { repository: "other/guest", visibility: "private" },
};

async function createPolicy(repository: string, repositories: object) {
  const { root } = createTemporaryProject({
    ".config/metalbrain.mjs": `export default ${JSON.stringify({
      github: { repository, repositories },
    })};`,
  });

  return createDisclosurePolicy(await loadOwnSource(root));
}

describe("a text of a public repository", () => {
  test.each([
    ["Seen in acme/app.", "acme/app"],
    ["Seen in `Acme/App#4`", "Acme/App#4"],
    ["At acme/app@0123abc", "acme/app@0123abc"],
    [
      "See https://github.com/acme/app/issues/3",
      "github.com/acme/app/issues/3",
    ],
    ["From git@github.com:acme/app.git", "github.com:acme/app"],
    ["Blocked by #{app.12}.", "app.12"],
    ["Draft app.new-login", "app.new-login"],
    ["Seen in acme/unlisted", "acme/unlisted"],
    ["Seen in other/guest#1", "other/guest#1"],
  ])("may not write %j", async (text, reference) => {
    const policy = await createPolicy("acme/lib", registered);

    expect(await policy.findRefusal("the body", { text })).toContain(
      `the body references \`${reference}\`, not stated public, while acme/lib is: everyone will read this text. Restate it as a generic symptom`,
    );
  });

  test("may reference itself, public repositories, other owners' and paths", async () => {
    const policy = await createPolicy("acme/lib", registered);

    const text = "acme/lib#1, acme/kit, kit.4, vuejs/core#2, src/app, @acme/app, app and app.ts";

    expect(await policy.findRefusal("the body", { text })).toBeUndefined();
  });
});

describe("isWithheld", () => {
  const { lib, ...unstated } = registered;

  test.each([
    ["a public repository", "acme/lib", registered, true],
    ["an unstated repository", "acme/lib", unstated, true],
    ["a private repository", "Acme/App", registered, false],
  ])("of %s", async (_, current, repositories, withheld) => {
    const policy = await createPolicy(current, repositories);

    expect(await policy.isWithheld("other/guest")).toBe(withheld);
    expect(await policy.isWithheld("acme/kit")).toBe(false);
    expect(await policy.isWithheld(current.toUpperCase())).toBe(false);
  });
});

test("judges a text by the repository written to", async () => {
  const policy = await createPolicy("acme/app", registered);

  const named = { text: "acme/app#4" };

  expect(await policy.findRefusal("it", named)).toBeUndefined();

  expect(await policy.findRefusal("it", named, "acme/lib")).toContain(
    "acme/app#4",
  );

  expect(await policy.nameOrigin("acme/lib")).toBeUndefined();

  expect(await policy.nameOrigin("other/guest")).toBe("acme/app");
});

test("fails naming the option when a visibility it needs is unstated", async () => {
  const { lib } = registered;

  const policy = await createPolicy("acme/app", { lib });

  const unstated = "whether acme/app is private or public: register it with its `visibility` in `github.repositories`";

  expect(await policy.findRefusal("it", { text: "acme/other" })).toContain(
    unstated,
  );

  expect(await policy.findRefusal("it", { text: "acme/lib" })).toBeUndefined();

  await expect(policy.nameOrigin("acme/lib")).rejects.toThrow(unstated);
});

test("refuses a registered repository without its visibility", async () => {
  await expect(createPolicy("acme/app", { lib: "acme/lib" })).rejects.toThrow(
    "visibility",
  );
});
