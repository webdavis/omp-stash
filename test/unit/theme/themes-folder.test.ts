import { expect, test } from "bun:test";
import { themesFolderOf } from "../../../src/theme/themes-folder.ts";
import { EnvironmentStub } from "../../helpers/environment-stub.ts";

test("the theme files sit in omp's agent folder when PI_CODING_AGENT_DIR names it", () => {
  const environment = new EnvironmentStub({ PI_CODING_AGENT_DIR: "/agent", HOME: "/home/me" });

  expect(themesFolderOf(environment)).toBe("/agent/omp-stash/themes");
});

test("the theme files sit in the agent folder of omp's config folder in the home folder", () => {
  const environment = new EnvironmentStub({ PI_CONFIG_DIR: ".pi", HOME: "/home/me" });

  expect(themesFolderOf(environment)).toBe("/home/me/.pi/agent/omp-stash/themes");
});

test("the theme files sit in ~/.omp/agent when omp's folders are not set", () => {
  const environment = new EnvironmentStub({ HOME: "/home/me" });

  expect(themesFolderOf(environment)).toBe("/home/me/.omp/agent/omp-stash/themes");
});
