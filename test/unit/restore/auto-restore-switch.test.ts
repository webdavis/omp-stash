import { expect, test } from "bun:test";
import { AutoRestoreSwitch } from "../../../src/restore/auto-restore-switch.ts";
import { SettingsStub } from "../../helpers/settings-stub.ts";
import { WorkplaceStub } from "../../helpers/workplace-stub.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

test("constructing it does not message its collaborators", () => {
  expect(() => makeSUT({ asked: false })).not.toThrow();
});

test("it starts at the setting", () => {
  const { sut } = makeSUT({ autoRestore: true });

  const on = sut.isOn();

  expect(on).toBe(true);
});

test("a toggle flips the switch for the session and returns the new state", () => {
  const { sut } = makeSUT({ autoRestore: false });

  const returned = sut.toggle();

  expect(returned).toBe(true);
  expect(sut.isOn()).toBe(true);
});

test("toggling again flips it back", () => {
  const { sut } = makeSUT({ autoRestore: false });

  sut.toggle();
  const returned = sut.toggle();

  expect(returned).toBe(false);
  expect(sut.isOn()).toBe(false);
});

test("a reloaded setting does not undo a toggle", () => {
  const { sut, settings } = makeSUT({ autoRestore: false });

  sut.toggle();
  settings.values = { autoRestore: false };

  expect(sut.isOn()).toBe(true);
});

test("entering the session the toggle was made in keeps the toggle", () => {
  const { sut } = makeSUT({ autoRestore: false });

  sut.toggle();
  sut.enterSession();

  expect(sut.isOn()).toBe(true);
});

test("entering another session returns the switch to the setting", () => {
  const { sut, workplace } = makeSUT({ autoRestore: false });

  sut.toggle();
  workplace.fields = { path: "/work", session: "session-2" };
  sut.enterSession();

  expect(sut.isOn()).toBe(false);
});

function makeSUT({ asked = true, autoRestore = false } = {}) {
  const settings = new SettingsStub(asked ? { autoRestore } : undefined);
  const workplace = new WorkplaceStub(asked ? { path: "/work", session: "session-1" } : undefined);
  const sut = new AutoRestoreSwitch(settings, workplace);
  trackForMemoryLeaks(sut, "AutoRestoreSwitch");
  trackForMemoryLeaks(settings, "SettingsStub");
  trackForMemoryLeaks(workplace, "WorkplaceStub");
  return { sut, settings, workplace };
}
