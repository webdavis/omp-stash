import { expect, test } from "bun:test";
import { EnglishSetupNotices } from "../../../src/notices/english-setup-notices.ts";
import { KeyedOnceGuard } from "../../../src/notices/keyed-once-guard.ts";
import { NotifierSpy } from "../../helpers/notifier-spy.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

test("constructing it does not message its collaborators", () => {
  const { notifier } = makeSUT();

  expect(notifier.messages).toEqual([]);
});

test("a newer database is warned", () => {
  const { sut, notifier } = makeSUT();

  sut.databaseNewer();

  expect(notifier.messages).toEqual([`warning the database is from a newer version, so it is read only`]);
});

test("a rejected setting is warned with its value and the one used", () => {
  const { sut, notifier } = makeSUT();

  sut.settingRejected("view", "grid", "list");

  expect(notifier.messages).toEqual([`warning view "grid" is not allowed, using list`]);
});

test("unreadable settings are warned", () => {
  const { sut, notifier } = makeSUT();

  sut.settingsUnreadable();

  expect(notifier.messages).toEqual([`warning couldn't read the settings, using the defaults`]);
});

test("a taken key is warned with its holder", () => {
  const { sut, notifier } = makeSUT();

  sut.keyTaken("alt+s", "omp app.clear", "stash");

  expect(notifier.messages).toEqual([`warning alt+s is already used by omp app.clear, so it will not stash`]);
});

test("a taken pick key is warned as not opening the picker", () => {
  const { sut, notifier } = makeSUT();

  sut.keyTaken("alt+shift+s", "omp app.model.cycle", "pick");

  expect(notifier.messages).toEqual([
    `warning alt+shift+s is already used by omp app.model.cycle, so it will not open the picker`,
  ]);
});

test.each([
  ["stash a copy", "stash a copy"],
  ["swap", "swap the prompt with a draft"],
] as const)("a taken %s key is warned with what it will not do", (use, lost) => {
  const { sut, notifier } = makeSUT();

  sut.keyTaken("alt+x", "omp app.model.cycle", use);

  expect(notifier.messages).toEqual([`warning alt+x is already used by omp app.model.cycle, so it will not ${lost}`]);
});

test("unreadable settings show once", () => {
  const { sut, notifier } = makeSUT();

  sut.settingsUnreadable();
  sut.settingsUnreadable();

  expect(notifier.messages).toEqual([`warning couldn't read the settings, using the defaults`]);
});

test("a newer database shows once", () => {
  const { sut, notifier } = makeSUT();

  sut.databaseNewer();
  sut.databaseNewer();

  expect(notifier.messages).toEqual([`warning the database is from a newer version, so it is read only`]);
});

test("a rejected setting shows once per name", () => {
  const { sut, notifier } = makeSUT();

  sut.settingRejected("view", "x", "list");
  sut.settingRejected("view", "y", "list");
  sut.settingRejected("scope", "z", "path");

  expect(notifier.messages).toEqual([
    `warning view "x" is not allowed, using list`,
    `warning scope "z" is not allowed, using path`,
  ]);
});

test("a taken key shows once per key", () => {
  const { sut, notifier } = makeSUT();

  sut.keyTaken("alt+s", "omp", "stash");
  sut.keyTaken("alt+s", "other", "pick");
  sut.keyTaken("alt+shift+s", "omp", "pick");

  expect(notifier.messages).toEqual([
    `warning alt+s is already used by omp, so it will not stash`,
    `warning alt+shift+s is already used by omp, so it will not open the picker`,
  ]);
});

function makeSUT() {
  const notifier = new NotifierSpy();
  const guard = new KeyedOnceGuard();
  const sut = new EnglishSetupNotices(notifier, guard);
  trackForMemoryLeaks(sut, "EnglishSetupNotices");
  trackForMemoryLeaks(notifier, "NotifierSpy");
  trackForMemoryLeaks(guard, "KeyedOnceGuard");
  return { sut, notifier };
}
