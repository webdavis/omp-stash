import { expect, test } from "bun:test";
import { filterFor, nextScope, type Place } from "../../../src/draft/scope.ts";

const PLACE: Place = { path: "/work/app/src", projectKey: "/work/app" };

test("all gives the all filter", () => {
  expect(filterFor("all", PLACE)).toEqual({ kind: "all" });
});

test("path gives the place's path", () => {
  expect(filterFor("path", PLACE)).toEqual({ kind: "path", path: "/work/app/src" });
});

test("project gives the place's project key", () => {
  expect(filterFor("project", PLACE)).toEqual({ kind: "project", key: "/work/app" });
});

test("project carries the place's repository", () => {
  const place: Place = { ...PLACE, repo: "/work/app/.git" };

  expect(filterFor("project", place)).toEqual({ kind: "project", key: "/work/app", repo: "/work/app/.git" });
});

test("path is followed by project", () => {
  expect(nextScope("path")).toBe("project");
});

test("project is followed by all", () => {
  expect(nextScope("project")).toBe("all");
});

test("all is followed by path again", () => {
  expect(nextScope("all")).toBe("path");
});
