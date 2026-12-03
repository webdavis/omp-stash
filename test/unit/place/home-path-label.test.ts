import { expect, test } from "bun:test";
import { homePathLabelOf } from "../../../src/place/home-path-label.ts";

const HOME = "/home/me";

test("a path under home starts with a tilde", () => {
  expect(homePathLabelOf("/home/me/scratch", HOME)).toBe("~/scratch");
});

test("a path elsewhere stays whole", () => {
  expect(homePathLabelOf("/tmp/scratch", HOME)).toBe("/tmp/scratch");
});

test("home itself reads a tilde", () => {
  expect(homePathLabelOf("/home/me", HOME)).toBe("~");
});

test("a path that only begins with home's name is not shortened", () => {
  expect(homePathLabelOf("/home/me2/scratch", HOME)).toBe("/home/me2/scratch");
});

test("with no home every path stays whole", () => {
  expect(homePathLabelOf("/home/me/scratch", undefined)).toBe("/home/me/scratch");
});
