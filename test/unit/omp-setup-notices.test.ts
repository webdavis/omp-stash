import { expect, test } from "bun:test";
import { OmpSetupNotices } from "../../src/omp-setup-notices.ts";
import { OmpNotifySpy } from "../helpers/omp-notify-spy.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not message its collaborators", () => {
  const { omp } = makeSUT();

  expect(omp.messages).toEqual([]);
});

test("a newer database is warned", () => {
  const { sut, omp } = makeSUT();

  sut.databaseNewer();

  expect(omp.messages).toEqual([`warning omp-stash: the database is from a newer version, so it is read only`]);
});

test("a rejected setting is warned with its value and the one used", () => {
  const { sut, omp } = makeSUT();

  sut.settingRejected("view", "grid", "list");

  expect(omp.messages).toEqual([`warning omp-stash: view "grid" is not allowed, using list`]);
});

test("unreadable settings are warned", () => {
  const { sut, omp } = makeSUT();

  sut.settingsUnreadable();

  expect(omp.messages).toEqual([`warning omp-stash: couldn't read the settings, using the defaults`]);
});

test("a taken key is warned with its holder", () => {
  const { sut, omp } = makeSUT();

  sut.keyTaken("alt+s", "omp app.clear");

  expect(omp.messages).toEqual([`warning omp-stash: alt+s is already used by omp app.clear, so it will not stash`]);
});

function makeSUT() {
  const omp = new OmpNotifySpy();
  const sut = new OmpSetupNotices(omp.context);
  trackForMemoryLeaks(sut, "OmpSetupNotices");
  trackForMemoryLeaks(omp, "OmpNotifySpy");
  return { sut, omp };
}
