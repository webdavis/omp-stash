import { expect, test } from "bun:test";
import { SettingThemes } from "../../../src/theme/setting-themes.ts";
import { PLUM } from "../../../src/theme/palette.ts";
import { SettingsStub } from "../../helpers/settings-stub.ts";
import { ThemeFilesSpy, type ThemeFile } from "../../helpers/theme-files-spy.ts";
import { ThemeNoticesSpy } from "../../helpers/theme-notices-spy.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

const FOLDER = "/agent/omp-stash/themes";
const MINE = `${FOLDER}/mine.json`;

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

test("a theme file's colours replace plum's, and plum gives the rest", () => {
  const { sut } = makeSUT("mine", { [MINE]: { text: `{"colors":{"tabOn":"#aa3355"}}`, modified: 1 } });

  const palette = sut.palette();

  expect(palette).toEqual({ ...PLUM, tabOn: "#aa3355" });
});

test("a theme without a file uses plum and says where its file should be", () => {
  const { sut, notices } = makeSUT("mine");

  const palette = sut.palette();

  expect(palette).toEqual(PLUM);
  expect(notices.messages).toEqual([`noFile mine ${MINE}`]);
});

test("the plum theme is built in and needs no file", () => {
  const { sut, themeFiles, notices } = makeSUT("plum");

  const palette = sut.palette();

  expect(palette).toEqual(PLUM);
  expect([...themeFiles.reads, ...notices.messages]).toEqual([]);
});

test("a theme file's colour that is not #rrggbb, or that names no slot, is ignored and named", () => {
  const colors = { tabOn: "#aa3355", bar: "purple", count: 5, tabon: "#000000" };
  const { sut, notices } = makeSUT("mine", { [MINE]: { text: JSON.stringify({ colors }), modified: 1 } });

  const palette = sut.palette();

  expect(palette).toEqual({ ...PLUM, tabOn: "#aa3355" });
  expect(notices.messages).toEqual([
    `notColour mine bar "purple"`,
    `notColour mine count 5`,
    `notColour mine tabon "#000000"`,
  ]);
});

test.each(["{not json", "null", `{"colours":{}}`, `{"colors":["#aa3355"]}`])(
  "a theme file that holds no colours object uses plum and says so: %s",
  (text) => {
    const { sut, notices } = makeSUT("mine", { [MINE]: { text, modified: 1 } });

    const palette = sut.palette();

    expect(palette).toEqual(PLUM);
    expect(notices.messages).toEqual([`notTheme mine ${MINE}`]);
  },
);

test("a theme file is read again only after it changed", () => {
  const file = { text: `{"colors":{"tabOn":"#aa3355"}}`, modified: 1 };
  const { sut, themeFiles } = makeSUT("mine", { [MINE]: file });
  sut.palette();
  sut.palette();
  themeFiles.files[MINE] = { text: `{"colors":{"tabOn":"#113355"}}`, modified: 2 };

  const palette = sut.palette();

  expect(palette.tabOn).toBe("#113355");
  expect(themeFiles.reads).toEqual([MINE, MINE]);
});

test("the theme tells once that its file changed after its colours were read", () => {
  const { sut, themeFiles } = makeSUT("mine", { [MINE]: { text: `{"colors":{}}`, modified: 1 } });
  sut.palette();
  const before = sut.changed();
  themeFiles.files[MINE] = { text: `{"colors":{}}`, modified: 2 };

  const changes = [sut.changed(), sut.changed()];

  expect([before, ...changes]).toEqual([false, true, false]);
});

test("the theme tells once that the theme setting names another theme", () => {
  const { sut, settings } = makeSUT("plum");
  sut.palette();
  settings.values = { theme: "omp" };

  const changes = [sut.changed(), sut.changed()];

  expect(changes).toEqual([true, false]);
});

function makeSUT(theme: string | undefined, files: Record<string, ThemeFile> = {}) {
  const settings = new SettingsStub(theme === undefined ? undefined : { theme });
  const themeFiles = new ThemeFilesSpy(files);
  const notices = new ThemeNoticesSpy();
  const sut = new SettingThemes(settings, FOLDER, themeFiles, notices);
  trackForMemoryLeaks(sut, "SettingThemes");
  trackForMemoryLeaks(settings, "SettingsStub");
  trackForMemoryLeaks(themeFiles, "ThemeFilesSpy");
  trackForMemoryLeaks(notices, "ThemeNoticesSpy");
  return { sut, themeFiles, notices, settings };
}
