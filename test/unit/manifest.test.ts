import { expect, test } from "bun:test";
import { SCOPES } from "../../src/stash/scope.ts";
import { DEFAULT_SETTINGS, LIST_SIZES, PLACEMENTS, VIEWS } from "../../src/settings/stash-settings.ts";

const { settings } = (await Bun.file(new URL("../../package.json", import.meta.url)).json()).omp;

test("the manifest offers exactly the settings the extension reads", () => {
  expect(Object.keys(settings).sort()).toEqual(Object.keys(DEFAULT_SETTINGS).sort());
});

test("the manifest gives each setting the default the extension falls back to", () => {
  const defaults = Object.fromEntries(Object.keys(settings).map((name) => [name, settings[name].default]));

  expect(defaults).toEqual(DEFAULT_SETTINGS);
});

test("the manifest offers the placements the extension allows", () => {
  expect(settings.placement.values).toEqual([...PLACEMENTS]);
});

test("the manifest offers the views the extension allows", () => {
  expect(settings.view.values).toEqual([...VIEWS]);
});

test("the manifest offers the scopes the extension allows", () => {
  expect(settings.scope.values).toEqual([...SCOPES]);
});

test("the manifest's list size range covers the sizes the extension allows", () => {
  const { min, max, step } = settings.listSize;

  const offered = Array.from({ length: (max - min) / step + 1 }, (_, index) => min + index * step);

  expect(offered).toEqual([...LIST_SIZES]);
});
