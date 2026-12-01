import { expect, test } from "bun:test";
import { DEFAULT_SETTINGS } from "../../src/stash-settings.ts";

const { settings } = (await Bun.file(new URL("../../package.json", import.meta.url)).json()).omp;

test("the manifest offers exactly the settings the extension reads", () => {
  expect(Object.keys(settings).sort()).toEqual(Object.keys(DEFAULT_SETTINGS).sort());
});

test("the manifest gives each setting the default the extension falls back to", () => {
  const defaults = Object.fromEntries(Object.keys(settings).map((name) => [name, settings[name].default]));

  expect(defaults).toEqual(DEFAULT_SETTINGS);
});
