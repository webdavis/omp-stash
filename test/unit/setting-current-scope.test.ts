import { expect, test } from "bun:test";
import { PlaceScopeFilters } from "../../src/place-scope-filters.ts";
import { SettingCurrentScope } from "../../src/setting-current-scope.ts";
import type { Place, Scope } from "../../src/scope.ts";
import { SettingsStub } from "../helpers/settings-stub.ts";
import { CurrentPlaceStub } from "../helpers/current-place-stub.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

const FIRST: Place = { path: "/work/a", projectKey: "/work" };
const SECOND: Place = { path: "/work/b", projectKey: "/work" };
test("constructing it does not message its collaborators", () => {
  expect(() => makeSUT({ asked: false })).not.toThrow();
});

test("it returns the filter for the setting's scope", async () => {
  const { sut } = makeSUT({ scope: "project" });

  const filter = await sut.filter();

  expect(filter).toEqual({ kind: "project", key: "/work" });
});

test("it follows a change of path", async () => {
  const { sut, places } = makeSUT();

  const first = await sut.filter();
  places.place = SECOND;
  const second = await sut.filter();

  expect([first, second]).toEqual([
    { kind: "path", path: "/work/a" },
    { kind: "path", path: "/work/b" },
  ]);
});

test("it follows a reloaded setting", async () => {
  const { sut, settings } = makeSUT();

  await sut.filter();
  settings.values = { scope: "all" };
  const filter = await sut.filter();

  expect(filter).toEqual({ kind: "all" });
});

function makeSUT({ asked = true, scope = "path" as Scope } = {}) {
  const settings = new SettingsStub(asked ? { scope } : undefined);
  const places = new CurrentPlaceStub(asked ? FIRST : undefined);
  const filters = new PlaceScopeFilters();
  const sut = new SettingCurrentScope(settings, places, filters);
  trackForMemoryLeaks(sut, "SettingCurrentScope");
  trackForMemoryLeaks(settings, "SettingsStub");
  trackForMemoryLeaks(places, "CurrentPlaceStub");
  trackForMemoryLeaks(filters, "PlaceScopeFilters");
  return { sut, settings, places };
}
