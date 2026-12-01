import { expect, test } from "bun:test";
import { KeyedOnceGuard } from "../../src/keyed-once-guard.ts";
import { WarnOnceSetupNotices } from "../../src/warn-once-setup-notices.ts";
import { SetupNoticesSpy } from "../helpers/setup-notices-spy.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not message its collaborators", () => {
  const { notices } = makeSUT();

  expect(notices.messages).toEqual([]);
});

test("unreadable settings pass once", () => {
  const { sut, notices } = makeSUT();

  sut.settingsUnreadable();
  sut.settingsUnreadable();

  expect(notices.messages).toEqual(["settingsUnreadable"]);
});

test("a newer database passes once", () => {
  const { sut, notices } = makeSUT();

  sut.databaseNewer();
  sut.databaseNewer();

  expect(notices.messages).toEqual(["databaseNewer"]);
});

test("a rejected setting passes once per name", () => {
  const { sut, notices } = makeSUT();

  sut.settingRejected("view", "x", "list");
  sut.settingRejected("view", "y", "list");
  sut.settingRejected("scope", "z", "path");

  expect(notices.messages).toEqual(['settingRejected view "x" "list"', 'settingRejected scope "z" "path"']);
});

test("a taken key passes once", () => {
  const { sut, notices } = makeSUT();

  sut.keyTaken("alt+s", "omp", "stash");
  sut.keyTaken("alt+s", "omp", "stash");

  expect(notices.messages).toEqual(["keyTaken alt+s omp stash"]);
});

test("a different taken key passes too", () => {
  const { sut, notices } = makeSUT();

  sut.keyTaken("alt+s", "omp", "stash");
  sut.keyTaken("alt+shift+s", "omp", "pick");

  expect(notices.messages).toEqual(["keyTaken alt+s omp stash", "keyTaken alt+shift+s omp pick"]);
});

function makeSUT() {
  const notices = new SetupNoticesSpy();
  const sut = new WarnOnceSetupNotices(notices, new KeyedOnceGuard());
  trackForMemoryLeaks(sut, "WarnOnceSetupNotices");
  trackForMemoryLeaks(notices, "SetupNoticesSpy");
  return { sut, notices };
}
