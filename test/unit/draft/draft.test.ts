import { expect, test } from "bun:test";
import { projectAt } from "../../../src/draft/draft.ts";

test("a project with no name is named after its root folder", () => {
  expect(projectAt("/work/app")).toEqual({ root: "/work/app", name: "app" });
});

test("a project with a name keeps it", () => {
  expect(projectAt("/work/app", "App")).toEqual({ root: "/work/app", name: "App" });
});
