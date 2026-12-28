import { expect, test } from "bun:test";
import { ValidatedSettings } from "../../../src/settings/validated-settings.ts";
import type { StashSettings } from "../../../src/settings/stash-settings.ts";
import { PluginSettingsStoreSpy } from "../../helpers/plugin-settings-store-spy.ts";
import { SetupNoticesSpy } from "../../helpers/setup-notices-spy.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

const PLUGIN = "@webdavis/omp-stash";
const CWD = "/work/omp-stash";
const DEFAULTS: StashSettings = {
  placement: "above",
  view: "list",
  listSize: 2,
  stashKey: "ctrl+alt+s",
  pickKey: "ctrl+alt+p",
  stashCopyKey: "ctrl+alt+y",
  swapKey: "ctrl+alt+x",
  autoRestore: false,
  scope: "path",
  theme: "plum",
  pickerUpKeys: "up ctrl+p",
  pickerDownKeys: "down ctrl+n",
  pickerInsertKeys: "enter",
  pickerKeepKeys: "alt+i",
  pickerStartKeys: "alt+up alt+k",
  pickerEndKeys: "alt+down alt+j",
  pickerMarkKeys: "tab",
  pickerCopyKeys: "ctrl+y",
  pickerEditKeys: "alt+e",
  pickerSaveKeys: "ctrl+s",
  pickerCancelKeys: "ctrl+c",
  pickerEditorKeys: "ctrl+g",
  pickerDeleteKeys: "ctrl+x",
  pickerUndoKeys: "ctrl+- ctrl+_ ctrl+shift+-",
  pickerScopeKeys: "ctrl+space",
  pickerCloseKeys: "escape ctrl+c",
  pickerHelpKeys: "ctrl+/",
  pickerPreviewKeys: "alt+p",
  pickerRawKeys: "alt+r",
  pickerPreviewDownKeys: "ctrl+shift+n shift+down",
  pickerPreviewUpKeys: "ctrl+shift+p shift+up",
};

test("constructing it does not message its collaborators", () => {
  const { store, notices } = makeSUT();

  expect(store.messages).toEqual([]);
  expect(notices.messages).toEqual([]);
});

test("before a load the defaults apply", () => {
  const { sut } = makeSUT();

  expect(sut.current()).toEqual(DEFAULTS);
});

test("a loaded value replaces its default", async () => {
  const { sut, store } = makeSUT({ placement: "below" });

  await sut.load(CWD);

  expect(sut.current()).toEqual({ ...DEFAULTS, placement: "below" });
  expect(store.messages).toEqual([`read ${PLUGIN} ${CWD}`]);
});

test("a rejected value uses the default and is reported", async () => {
  const { sut, notices } = makeSUT({ placement: "sideways" });

  await sut.load(CWD);

  expect(sut.current().placement).toBe(DEFAULTS.placement);
  expect(notices.messages).toEqual([`settingRejected placement "sideways" ${JSON.stringify(DEFAULTS.placement)}`]);
});

test("a store that fails gives every default and says so", async () => {
  const { sut, notices } = makeSUT(new Error("unreadable"));

  await sut.load(CWD);

  expect(sut.current()).toEqual(DEFAULTS);
  expect(notices.messages).toEqual(["settingsUnreadable"]);
});

function makeSUT(answer: Record<string, unknown> | Error = {}) {
  const store = new PluginSettingsStoreSpy(answer);
  const notices = new SetupNoticesSpy();
  const sut = new ValidatedSettings(store, notices);
  trackForMemoryLeaks(sut, "ValidatedSettings");
  trackForMemoryLeaks(store, "PluginSettingsStoreSpy");
  trackForMemoryLeaks(notices, "SetupNoticesSpy");
  return { sut, store, notices };
}
