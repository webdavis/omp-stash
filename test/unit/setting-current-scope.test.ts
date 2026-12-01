import { expect, test } from "bun:test";
import { SettingCurrentScope } from "../../src/setting-current-scope.ts";
import type { Place, Scope, ScopeFilter } from "../../src/scope.ts";
import { SettingsStub } from "../helpers/settings-stub.ts";
import { ScopeFiltersSpy } from "../helpers/scope-filters-spy.ts";
import { CurrentPlaceStub } from "../helpers/current-place-stub.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

const FIRST: Place = { path: "/work/a", projectKey: "/work" };
const SECOND: Place = { path: "/work/b", projectKey: "/work" };
const UNDER: Record<Scope, ScopeFilter> = {
  path: { kind: "path", path: "/work/a" },
  project: { kind: "project", key: "/work" },
  all: { kind: "all" },
};

test("constructing it does not message its collaborators", () => {
  const { filters } = makeSUT({ asked: false });

  expect(filters.messages).toEqual([]);
});

test("it returns the filter for the setting's scope", async () => {
  const { sut, filters } = makeSUT({ scope: "project" });

  const filter = await sut.filter();

  expect(filter).toEqual(UNDER.project);
  expect(filters.messages).toEqual(["filterFor project /work/a"]);
});

test("it follows a change of path", async () => {
  const { sut, places, filters } = makeSUT();

  await sut.filter();
  places.place = SECOND;
  await sut.filter();

  expect(filters.messages).toEqual(["filterFor path /work/a", "filterFor path /work/b"]);
});

test("it follows a reloaded setting", async () => {
  const { sut, settings } = makeSUT();

  await sut.filter();
  settings.values = { scope: "all" };
  const filter = await sut.filter();

  expect(filter).toEqual(UNDER.all);
});

function makeSUT({ asked = true, scope = "path" as Scope } = {}) {
  const settings = new SettingsStub(asked ? { scope } : undefined);
  const places = new CurrentPlaceStub(asked ? FIRST : undefined);
  const filters = new ScopeFiltersSpy(UNDER);
  const sut = new SettingCurrentScope(settings, places, filters);
  trackForMemoryLeaks(sut, "SettingCurrentScope");
  trackForMemoryLeaks(settings, "SettingsStub");
  trackForMemoryLeaks(places, "CurrentPlaceStub");
  trackForMemoryLeaks(filters, "ScopeFiltersSpy");
  return { sut, settings, places, filters };
}
