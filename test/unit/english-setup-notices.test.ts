import { expect, test } from "bun:test";
import { EnglishSetupNotices } from "../../src/english-setup-notices.ts";
import { NotifierSpy } from "../helpers/notifier-spy.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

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

function makeSUT() {
  const notifier = new NotifierSpy();
  const sut = new EnglishSetupNotices(notifier);
  trackForMemoryLeaks(sut, "EnglishSetupNotices");
  trackForMemoryLeaks(notifier, "NotifierSpy");
  return { sut, notifier };
}
