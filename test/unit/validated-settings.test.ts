import { expect, test } from "bun:test";
import { ValidatedSettings } from "../../src/validated-settings.ts";
import type { PluginSettingsStore } from "../../src/plugin-settings-store.ts";
import type { StashSettings } from "../../src/stash-settings.ts";
import { SetupNoticesSpy } from "../helpers/setup-notices-spy.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

const PLUGIN = "@webdavis/omp-stash";
const CWD = "/work/omp-stash";
const DEFAULTS: StashSettings = {
  placement: "above",
  view: "list",
  listSize: 2,
  stashKey: "alt+s",
  pickKey: "alt+shift+s",
  autoRestore: false,
  scope: "path",
  pickerUpKeys: "up ctrl+p",
  pickerDownKeys: "down ctrl+n",
  pickerInsertKeys: "enter",
  pickerStartKeys: "ctrl+a",
  pickerEndKeys: "ctrl+e",
  pickerDeleteKeys: "ctrl+x",
  pickerUndoKeys: "ctrl+- ctrl+_ ctrl+shift+-",
  pickerScopeKeys: "ctrl+space",
  pickerCloseKeys: "escape ctrl+c",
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

test("a value outside an enum uses the default and says so", async () => {
  const { sut, notices } = makeSUT({ placement: "sideways" });

  await sut.load(CWD);

  expect(sut.current().placement).toBe(DEFAULTS.placement);
  expect(notices.messages).toEqual([`settingRejected placement "sideways" ${JSON.stringify(DEFAULTS.placement)}`]);
});

test("a list size outside 1 to 3 uses the default and says so", async () => {
  const { sut, notices } = makeSUT({ listSize: 4 });

  await sut.load(CWD);

  expect(sut.current().listSize).toBe(DEFAULTS.listSize);
  expect(notices.messages).toEqual([`settingRejected listSize 4 ${JSON.stringify(DEFAULTS.listSize)}`]);
});

test("a value of the wrong type uses the default and says so", async () => {
  const { sut, notices } = makeSUT({ autoRestore: 1 });

  await sut.load(CWD);

  expect(sut.current().autoRestore).toBe(DEFAULTS.autoRestore);
  expect(notices.messages).toEqual([`settingRejected autoRestore 1 ${JSON.stringify(DEFAULTS.autoRestore)}`]);
});

test("a loaded picker key setting replaces its default", async () => {
  const { sut } = makeSUT({ pickerCloseKeys: "q escape" });

  await sut.load(CWD);

  expect(sut.current()).toEqual({ ...DEFAULTS, pickerCloseKeys: "q escape" });
});

test("a picker key setting that names no key uses the default and says so", async () => {
  const { sut, notices } = makeSUT({ pickerCloseKeys: "  " });

  await sut.load(CWD);

  expect(sut.current().pickerCloseKeys).toBe(DEFAULTS.pickerCloseKeys);
  expect(notices.messages).toEqual([
    `settingRejected pickerCloseKeys "  " ${JSON.stringify(DEFAULTS.pickerCloseKeys)}`,
  ]);
});

test("a picker key setting that holds an unknown key name uses the default and says so", async () => {
  const { sut, notices } = makeSUT({ pickerCloseKeys: "esc ctrl+c" });

  await sut.load(CWD);

  expect(sut.current().pickerCloseKeys).toBe(DEFAULTS.pickerCloseKeys);
  expect(notices.messages).toEqual([
    `settingRejected pickerCloseKeys "esc ctrl+c" ${JSON.stringify(DEFAULTS.pickerCloseKeys)}`,
  ]);
});

test("a picker key whose modifiers are not in the order omp names them uses the default and says so", async () => {
  const { sut, notices } = makeSUT({ pickerDeleteKeys: "shift+ctrl+x" });

  await sut.load(CWD);

  expect(sut.current().pickerDeleteKeys).toBe(DEFAULTS.pickerDeleteKeys);
  expect(notices.messages).toEqual([
    `settingRejected pickerDeleteKeys "shift+ctrl+x" ${JSON.stringify(DEFAULTS.pickerDeleteKeys)}`,
  ]);
});

test("an empty key uses the default and says so", async () => {
  const { sut, notices } = makeSUT({ stashKey: "" });

  await sut.load(CWD);

  expect(sut.current().stashKey).toBe(DEFAULTS.stashKey);
  expect(notices.messages).toEqual([`settingRejected stashKey "" ${JSON.stringify(DEFAULTS.stashKey)}`]);
});

test("a store that fails gives every default and says so", async () => {
  const { sut, notices } = makeSUT(new Error("unreadable"));

  await sut.load(CWD);

  expect(sut.current()).toEqual(DEFAULTS);
  expect(notices.messages).toEqual(["settingsUnreadable"]);
});

test("settings the extension does not know are ignored", async () => {
  const { sut, notices } = makeSUT({ colour: "red" });

  await sut.load(CWD);

  expect(sut.current()).toStrictEqual(DEFAULTS);
  expect(notices.messages).toEqual([]);
});

test("a view outside its values uses the default and says so", async () => {
  const { sut, notices } = makeSUT({ view: "grid" });

  await sut.load(CWD);

  expect(sut.current().view).toBe(DEFAULTS.view);
  expect(notices.messages).toEqual([`settingRejected view "grid" ${JSON.stringify(DEFAULTS.view)}`]);
});

test("a scope outside its values uses the default and says so", async () => {
  const { sut, notices } = makeSUT({ scope: "universe" });

  await sut.load(CWD);

  expect(sut.current().scope).toBe(DEFAULTS.scope);
  expect(notices.messages).toEqual([`settingRejected scope "universe" ${JSON.stringify(DEFAULTS.scope)}`]);
});

test("a pick key that is not text uses the default and says so", async () => {
  const { sut, notices } = makeSUT({ pickKey: 5 });

  await sut.load(CWD);

  expect(sut.current().pickKey).toBe(DEFAULTS.pickKey);
  expect(notices.messages).toEqual([`settingRejected pickKey 5 ${JSON.stringify(DEFAULTS.pickKey)}`]);
});

test("a setting left unset is not reported", async () => {
  const { sut, notices } = makeSUT({ view: "summary" });

  await sut.load(CWD);

  expect(notices.messages).toEqual([]);
});

class PluginSettingsStoreSpy implements PluginSettingsStore {
  readonly messages: string[] = [];

  constructor(private readonly answer: Record<string, unknown> | Error) {}

  async read(plugin: string, cwd: string): Promise<Record<string, unknown>> {
    this.messages.push(`read ${plugin} ${cwd}`);
    if (this.answer instanceof Error) throw this.answer;
    return this.answer;
  }
}

function makeSUT(answer: Record<string, unknown> | Error = {}) {
  const store = new PluginSettingsStoreSpy(answer);
  const notices = new SetupNoticesSpy();
  const sut = new ValidatedSettings(store, notices);
  trackForMemoryLeaks(sut, "ValidatedSettings");
  trackForMemoryLeaks(store, "PluginSettingsStoreSpy");
  trackForMemoryLeaks(notices, "SetupNoticesSpy");
  return { sut, store, notices };
}
