import { expect, test } from "bun:test";
import type { CommandNotices } from "../../src/command-notices.ts";
import type { SetupNotices } from "../../src/setup-notices.ts";
import type { StashNotices } from "../../src/stash-notices.ts";
import type { Scope } from "../../src/scope.ts";
import type { StoreFailure } from "../../src/store-result.ts";
import { WarnOnceNotifier } from "../../src/warn-once-notifier.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not message its collaborators", () => {
  const { notices } = makeSUT();

  expect(notices.messages).toEqual([]);
});

test("nothing stashed passes every time", () => {
  const { sut, notices } = makeSUT();

  sut.nothingStashed();
  sut.nothingStashed();

  expect(notices.messages).toEqual(["nothingStashed", "nothingStashed"]);
});

test("refusals pass every time", () => {
  const { sut, notices } = makeSUT();

  sut.refused("chip");
  sut.refused("chip");

  expect(notices.messages).toEqual(["refused chip", "refused chip"]);
});

test("a failure passes once per reason", () => {
  const { sut, notices } = makeSUT();

  sut.failed("locked");
  sut.failed("locked");

  expect(notices.messages).toEqual(["failed locked"]);
});

test("a different failure still passes", () => {
  const { sut, notices } = makeSUT();

  sut.failed("locked");
  sut.failed("read-only");

  expect(notices.messages).toEqual(["failed locked", "failed read-only"]);
});

test("a failed remove passes once per reason", () => {
  const { sut, notices } = makeSUT();

  sut.notRemoved("locked");
  sut.notRemoved("locked");
  sut.notRemoved("read-only");

  expect(notices.messages).toEqual(["notRemoved locked", "notRemoved read-only"]);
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

  expect(notices.messages).toEqual(["settingRejected view", "settingRejected scope"]);
});

test("a taken key passes once", () => {
  const { sut, notices } = makeSUT();

  sut.keyTaken("alt+s", "omp");
  sut.keyTaken("alt+s", "omp");

  expect(notices.messages).toEqual(["keyTaken alt+s"]);
});

test("a different taken key passes too", () => {
  const { sut, notices } = makeSUT();

  sut.keyTaken("alt+s", "omp");
  sut.keyTaken("alt+shift+s", "omp");

  expect(notices.messages).toEqual(["keyTaken alt+s", "keyTaken alt+shift+s"]);
});

test("command notices pass every time", () => {
  const { sut, notices } = makeSUT();

  sut.autoRestore(true);
  sut.autoRestore(true);
  sut.usage();
  sut.usage();
  sut.summary({ count: 1, scope: "path", autoRestore: true, databasePath: "/db" });
  sut.summary({ count: 1, scope: "path", autoRestore: true, databasePath: "/db" });

  expect(notices.messages).toEqual([
    "autoRestore true",
    "autoRestore true",
    "usage",
    "usage",
    "summary 1",
    "summary 1",
  ]);
});

class NoticesSpy implements StashNotices, SetupNotices, CommandNotices {
  readonly messages: string[] = [];

  nothingStashed(): void {
    this.messages.push("nothingStashed");
  }

  refused(reason: "chip" | "too long"): void {
    this.messages.push(`refused ${reason}`);
  }

  failed(reason: StoreFailure): void {
    this.messages.push(`failed ${reason}`);
  }

  notRemoved(reason: StoreFailure): void {
    this.messages.push(`notRemoved ${reason}`);
  }

  settingRejected(name: string): void {
    this.messages.push(`settingRejected ${name}`);
  }

  settingsUnreadable(): void {
    this.messages.push("settingsUnreadable");
  }

  databaseNewer(): void {
    this.messages.push("databaseNewer");
  }

  keyTaken(key: string): void {
    this.messages.push(`keyTaken ${key}`);
  }

  autoRestore(on: boolean): void {
    this.messages.push(`autoRestore ${on}`);
  }

  summary(summary: { count: number; scope: Scope; autoRestore: boolean; databasePath: string }): void {
    this.messages.push(`summary ${summary.count}`);
  }

  usage(): void {
    this.messages.push("usage");
  }
}

function makeSUT() {
  const notices = new NoticesSpy();
  const sut = new WarnOnceNotifier(notices);
  trackForMemoryLeaks(sut, "WarnOnceNotifier");
  trackForMemoryLeaks(notices, "NoticesSpy");
  return { sut, notices };
}
