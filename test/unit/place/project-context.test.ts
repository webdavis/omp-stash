import { expect, test } from "bun:test";
import type { Origin } from "../../../src/draft/draft.ts";
import { projectContextOf } from "../../../src/place/project-context.ts";

const HOME = "/home/me";

test("a project with a branch gives its name as the place and its branch", () => {
  const origin: Origin = { project: { root: "/w/omp-stash", name: "omp-stash", branch: "feat/picker" } };

  expect(projectContextOf(origin, HOME)).toEqual({ place: "omp-stash", branch: "feat/picker" });
});

test("a project without a branch gives its name as the place", () => {
  const origin: Origin = { project: { root: "/w/omp-stash", name: "omp-stash" } };

  expect(projectContextOf(origin, HOME)).toEqual({ place: "omp-stash" });
});

test("no project gives the path shortened under home as the place", () => {
  const origin: Origin = { path: "/home/me/scratch" };

  expect(projectContextOf(origin, HOME)).toEqual({ place: "~/scratch" });
});

test("no project and no path gives an empty place", () => {
  const origin: Origin = {};

  expect(projectContextOf(origin, HOME)).toEqual({ place: "" });
});
