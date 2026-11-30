import { expect, test } from "bun:test";
import { PlaceScopeFilters } from "../../src/place-scope-filters.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("all gives the all filter", () => {
  const { sut } = makeSUT();

  const filter = sut.filterFor("all", { path: "/work/app/src", projectKey: "/work/app" });

  expect(filter).toEqual({ kind: "all" });
});

test("path gives the place's path", () => {
  const { sut } = makeSUT();

  const filter = sut.filterFor("path", { path: "/work/app/src", projectKey: "/work/app" });

  expect(filter).toEqual({ kind: "path", path: "/work/app/src" });
});

function makeSUT() {
  const sut = new PlaceScopeFilters();
  trackForMemoryLeaks(sut, "PlaceScopeFilters");
  return { sut };
}
