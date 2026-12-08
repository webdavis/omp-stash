import { expect, test } from "bun:test";
import { KeyRegistration } from "../../../src/keys/key-registration.ts";
import { KeyActionSpy } from "../../helpers/key-action-spy.ts";
import { KeyBinderSpy } from "../../helpers/key-binder-spy.ts";
import { KeyConflictsStub } from "../../helpers/key-conflicts-stub.ts";
import { SettingsStub } from "../../helpers/settings-stub.ts";
import { SetupNoticesSpy } from "../../helpers/setup-notices-spy.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

const KEYS = { stashKey: "alt+s", pickKey: "alt+shift+s", stashCopyKey: "ctrl+alt+s", swapKey: "alt+x" };

test("constructing it does not message its collaborators", () => {
  const { binder, stash, pick, stashCopy, swap, notices } = makeSUT();

  expect(binder.messages).toEqual([]);
  expect(stash.messages).toEqual([]);
  expect(pick.messages).toEqual([]);
  expect(stashCopy.messages).toEqual([]);
  expect(swap.messages).toEqual([]);
  expect(notices.messages).toEqual([]);
});

test("register binds each global key from the settings to its action", () => {
  const { sut, binder, stash, pick, stashCopy, swap } = makeSUT({
    keys: { stashKey: "ctrl+s", pickKey: "ctrl+p", stashCopyKey: "ctrl+o", swapKey: "ctrl+t" },
  });

  sut.register();

  expect(binder.messages).toEqual(["bind ctrl+s", "bind ctrl+p", "bind ctrl+o", "bind ctrl+t"]);
  expect(binder.actions).toEqual([stash, pick, stashCopy, swap]);
});

test.each([
  ["alt+s", "stash"],
  ["alt+shift+s", "pick"],
  ["ctrl+alt+s", "stash a copy"],
  ["alt+x", "swap"],
])("warnOfConflicts tells the user when omp already uses %s", (key, use) => {
  const { sut, notices } = makeSUT({ holders: { [key]: "app.agent.hub" } });

  sut.warnOfConflicts();

  expect(notices.messages).toEqual([`keyTaken ${key} app.agent.hub ${use}`]);
});

test("warnOfConflicts says nothing when omp uses none of the keys", () => {
  const { sut, notices } = makeSUT();

  sut.warnOfConflicts();

  expect(notices.messages).toEqual([]);
});

test("register still binds a key omp already uses", () => {
  const { sut, binder } = makeSUT({ holders: { "alt+s": "app.agent.hub", "alt+x": "app.model.cycle" } });

  sut.register();

  expect(binder.messages).toEqual(["bind alt+s", "bind alt+shift+s", "bind ctrl+alt+s", "bind alt+x"]);
});

function makeSUT({ keys = KEYS, holders = {} as Record<string, string> } = {}) {
  const settings = new SettingsStub(keys);
  const binder = new KeyBinderSpy();
  const conflicts = new KeyConflictsStub(holders);
  const stash = new KeyActionSpy();
  const pick = new KeyActionSpy();
  const stashCopy = new KeyActionSpy();
  const swap = new KeyActionSpy();
  const notices = new SetupNoticesSpy();
  const sut = new KeyRegistration(settings, binder, conflicts, { stash, pick, stashCopy, swap }, notices);
  trackForMemoryLeaks(sut, "KeyRegistration");
  trackForMemoryLeaks(settings, "SettingsStub");
  trackForMemoryLeaks(binder, "KeyBinderSpy");
  trackForMemoryLeaks(conflicts, "KeyConflictsStub");
  trackForMemoryLeaks(stash, "KeyActionSpy");
  trackForMemoryLeaks(pick, "KeyActionSpy");
  trackForMemoryLeaks(stashCopy, "KeyActionSpy");
  trackForMemoryLeaks(swap, "KeyActionSpy");
  trackForMemoryLeaks(notices, "SetupNoticesSpy");
  return { sut, binder, stash, pick, stashCopy, swap, notices };
}
