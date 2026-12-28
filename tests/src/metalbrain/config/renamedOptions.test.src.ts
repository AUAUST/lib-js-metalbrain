import { expect, test, vi } from "vitest";

import { declareObject } from "@auaust/nexus/options";

import { createMetalbrainConfig } from "#metalbrain/config/factories/createMetalbrainConfig.ts";

vi.mock(
  import("#metalbrain/config/config/schemas/hostSchema.ts"),
  async (importOriginal) => {
    const { hostSchema } = await importOriginal();

    return {
      hostSchema: { ...hostSchema, formerNames: ["program"] },
    };
  },
);

vi.mock(
  import("#metalbrain/config/config/schemas/metalbrainSchema.ts"),
  async (importOriginal) => {
    const {
      metalbrainSchema: { entries },
    } = await importOriginal();

    return {
      metalbrainSchema: declareObject(
        {
          ...entries,
          compass: { ...entries.compass, formerNames: ["mission"] },
          github: { ...entries.github, formerNames: ["forge"] },
          extensions: { ...entries.extensions, formerNames: ["packages"] },
        },
        {
          optional: true,
        },
      ),
    };
  },
);

test("reads each option under its former name in the part holding it, reporting the name", async () => {
  const computeCompass = vi.fn(() => "Sells shoes.");

  const computeForge = vi.fn(() => {
    return { repository: "acme/site" };
  });

  function format(content: string) {
    return content;
  }

  const config = createMetalbrainConfig({
    root: "/project",
    file: "metalbrain.ts",
    input: {
      mission: computeCompass,
      forge: computeForge,
      packages: ["@acme/ui"],
      program: { package: "@acme/host", format },
    },
  });

  expect(await config.loadHost()).toEqual({ format });
  expect(await config.loadExtensions()).toEqual(["@acme/ui"]);

  expect(computeCompass).not.toHaveBeenCalled();

  expect(await config.loadAgents()).toMatchObject({ compass: "Sells shoes." });

  expect(computeForge).not.toHaveBeenCalled();

  expect(await config.loadGithub()).toMatchObject({ repository: "acme/site" });

  await config.validate();

  expect(computeCompass).toHaveBeenCalledOnce();

  const findings = config.findings();

  expect(findings.filter(({ kind }) => kind === "unknown")).toEqual([]);

  for (const name of ["mission", "forge", "packages", "program"]) {
    expect(
      findings.filter(({ message }) => message.includes(name)),
    ).toHaveLength(1);
  }
});
