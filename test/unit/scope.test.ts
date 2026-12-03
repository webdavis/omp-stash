import { expect, test } from "bun:test";
import { filterFor, type Place } from "../../src/scope.ts";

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
