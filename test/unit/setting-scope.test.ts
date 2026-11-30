import { expect, test } from "bun:test";
import type { CurrentPlace } from "../../src/current-place.ts";
import { SettingScope } from "../../src/setting-scope.ts";
import type { Place, Scope, ScopeFilter } from "../../src/scope.ts";
import type { ScopeFilters } from "../../src/scope-filters.ts";
import { SettingsStub } from "../helpers/settings-stub.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

const FIRST: Place = { path: "/work/a", projectKey: "/work" };
const SECOND: Place = { path: "/work/b", projectKey: "/work" };

test("constructing it does not message its collaborators", () => {
  const { filters } = makeSUT({ asked: false });

  expect(filters.messages).toEqual([]);
});

test("it returns the filter for the setting's scope", async () => {
  const { sut, filters } = makeSUT({ scope: "project" });

  const filter = await sut.filter();

  expect(filter).toEqual({ kind: "project", key: "project /work/a" });
  expect(filters.messages).toEqual(["filterFor project /work/a"]);
});

test("it follows a change of path", async () => {
  const { sut, places } = makeSUT();

  await sut.filter();
  places.place = SECOND;
  const filter = await sut.filter();

  expect(filter).toEqual({ kind: "project", key: "path /work/b" });
});

test("it follows a reloaded setting", async () => {
  const { sut, settings } = makeSUT();

  await sut.filter();
  settings.values = { scope: "all" };
  const filter = await sut.filter();

  expect(filter).toEqual({ kind: "project", key: "all /work/a" });
});

class CurrentPlaceStub implements CurrentPlace {
  constructor(public place: Place | undefined) {}

  async now(): Promise<Place> {
    if (this.place === undefined) throw new Error("the place was asked");
    return this.place;
  }
}

class ScopeFiltersSpy implements ScopeFilters {
  readonly messages: string[] = [];

  filterFor(scope: Scope, place: Place): ScopeFilter {
    this.messages.push(`filterFor ${scope} ${place.path}`);
    return { kind: "project", key: `${scope} ${place.path}` };
  }
}

function makeSUT({ asked = true, scope = "path" as Scope } = {}) {
  const settings = new SettingsStub(asked ? { scope } : undefined);
  const places = new CurrentPlaceStub(asked ? FIRST : undefined);
  const filters = new ScopeFiltersSpy();
  const sut = new SettingScope(settings, places, filters);
  trackForMemoryLeaks(sut, "SettingScope");
  trackForMemoryLeaks(settings, "SettingsStub");
  trackForMemoryLeaks(places, "CurrentPlaceStub");
  trackForMemoryLeaks(filters, "ScopeFiltersSpy");
  return { sut, settings, places, filters };
}
