import { expect, test } from "bun:test";
import { SettingThemes } from "../../../src/theme/setting-themes.ts";
import { SettingsStub } from "../../helpers/settings-stub.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

test("constructing it does not read the settings", () => {
  expect(() => makeSUT(undefined)).not.toThrow();
});

test("the omp theme follows omp's own colours", () => {
  const { sut } = makeSUT("omp");

  const palette = sut.palette();

  expect(palette).toEqual({
    fill: "",
    line: "border",
    accent: "accent",
    key: "warning",
    muted: "muted",
    label: "dim",
    value: "text",
    text: "text",
    strong: "text",
    faint: "dim",
    selected: "selectedBg",
    chip: "selectedBg",
    bar: "accent",
    count: "warning",
    match: "error",
    tabOn: "selectedBg",
    tabOnText: "accent",
    tabOff: "",
    tabOffText: "muted",
    undoKey: "dim",
    caret: "inverse",
  });
});

function makeSUT(theme: string | undefined) {
  const settings = new SettingsStub(theme === undefined ? undefined : { theme });
  const sut = new SettingThemes(settings);
  trackForMemoryLeaks(sut, "SettingThemes");
  trackForMemoryLeaks(settings, "SettingsStub");
  return { sut };
}
