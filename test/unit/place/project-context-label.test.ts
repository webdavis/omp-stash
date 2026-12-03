import { expect, test } from "bun:test";
import type { Origin } from "../../../src/draft/draft.ts";
import { projectContextLabelOf } from "../../../src/place/project-context-label.ts";

const HOME = "/home/me";

test("a project with a branch reads its name and branch", () => {
  const origin: Origin = { project: { root: "/w/omp-stash", name: "omp-stash", branch: "feat/picker" } };

  expect(projectContextLabelOf(origin, HOME)).toBe("omp-stash · feat/picker");
});

test("a project without a branch reads its name", () => {
  const origin: Origin = { project: { root: "/w/omp-stash", name: "omp-stash" } };

  expect(projectContextLabelOf(origin, HOME)).toBe("omp-stash");
});

test("no project reads the path shortened under home", () => {
  const origin: Origin = { path: "/home/me/scratch" };

  expect(projectContextLabelOf(origin, HOME)).toBe("~/scratch");
});

test("no project and no path reads nothing", () => {
  const origin: Origin = {};

  expect(projectContextLabelOf(origin, HOME)).toBe("");
});
