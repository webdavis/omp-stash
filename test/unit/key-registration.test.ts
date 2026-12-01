import { expect, test } from "bun:test";
import type { KeyAction } from "../../src/key-action.ts";
import type { KeyBinder } from "../../src/key-binder.ts";
import type { KeyConflicts } from "../../src/key-conflicts.ts";
import { KeyRegistration } from "../../src/key-registration.ts";
import { KeyActionSpy } from "../helpers/key-action-spy.ts";
import { SettingsStub } from "../helpers/settings-stub.ts";
import { SetupNoticesSpy } from "../helpers/setup-notices-spy.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not message its collaborators", () => {
  const { binder, stash, pick, notices } = makeSUT("alt+s", "alt+shift+s");

  expect(binder.messages).toEqual([]);
  expect(stash.messages).toEqual([]);
  expect(pick.messages).toEqual([]);
  expect(notices.messages).toEqual([]);
});

test("register binds the stash key and the pick key from the settings", () => {
  const { sut, binder, stash, pick } = makeSUT("ctrl+s", "ctrl+p");

  sut.register();

  expect(binder.messages).toEqual(["bind ctrl+s", "bind ctrl+p"]);
  expect(binder.actions).toEqual([stash, pick]);
});

test("warnOfConflicts tells the user when omp already uses the stash key", () => {
  const { sut, notices } = makeSUT("alt+s", "alt+shift+s", { "alt+s": "app.agent.hub" });

  sut.warnOfConflicts();

  expect(notices.messages).toEqual(["keyTaken alt+s app.agent.hub stash"]);
});

test("warnOfConflicts tells the user when omp already uses the pick key", () => {
  const { sut, notices } = makeSUT("alt+s", "alt+shift+s", { "alt+shift+s": "app.model.cycle" });

  sut.warnOfConflicts();

  expect(notices.messages).toEqual(["keyTaken alt+shift+s app.model.cycle pick"]);
});

test("warnOfConflicts says nothing when omp uses neither key", () => {
  const { sut, notices } = makeSUT("alt+s", "alt+shift+s", {});

  sut.warnOfConflicts();

  expect(notices.messages).toEqual([]);
});

test("register still binds a key omp already uses", () => {
  const { sut, binder } = makeSUT("alt+s", "alt+shift+s", {
    "alt+s": "app.agent.hub",
    "alt+shift+s": "app.model.cycle",
  });

  sut.register();

  expect(binder.messages).toEqual(["bind alt+s", "bind alt+shift+s"]);
});

class KeyBinderSpy implements KeyBinder {
  readonly messages: string[] = [];
  readonly actions: KeyAction[] = [];

  bind(key: string, action: KeyAction): void {
    this.messages.push(`bind ${key}`);
    this.actions.push(action);
  }
}

class KeyConflictsStub implements KeyConflicts {
  constructor(private readonly holders: Record<string, string>) {}

  holderOf(key: string): string | undefined {
    return this.holders[key];
  }
}

function makeSUT(stashKey: string, pickKey: string, holders: Record<string, string> = {}) {
  const settings = new SettingsStub({ stashKey, pickKey });
  const binder = new KeyBinderSpy();
  const conflicts = new KeyConflictsStub(holders);
  const stash = new KeyActionSpy();
  const pick = new KeyActionSpy();
  const notices = new SetupNoticesSpy();
  const sut = new KeyRegistration(settings, binder, conflicts, stash, pick, notices);
  trackForMemoryLeaks(sut, "KeyRegistration");
  trackForMemoryLeaks(settings, "SettingsStub");
  trackForMemoryLeaks(binder, "KeyBinderSpy");
  trackForMemoryLeaks(conflicts, "KeyConflictsStub");
  trackForMemoryLeaks(stash, "KeyActionSpy");
  trackForMemoryLeaks(pick, "KeyActionSpy");
  trackForMemoryLeaks(notices, "SetupNoticesSpy");
  return { sut, binder, stash, pick, notices };
}
