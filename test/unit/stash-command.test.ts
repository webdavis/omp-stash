import { expect, test } from "bun:test";
import type { CommandNotices } from "../../src/command-notices.ts";
import type { Draft } from "../../src/draft.ts";
import type { Scope, ScopeFilter } from "../../src/scope.ts";
import { StashCommand } from "../../src/stash-command.ts";
import { CurrentScopeStub } from "../helpers/current-scope-stub.ts";
import { DraftReaderSpy } from "../helpers/draft-reader-spy.ts";
import { SettingsStub } from "../helpers/settings-stub.ts";
import { StashPathStub } from "../helpers/stash-path-stub.ts";
import { StoreObserverSpy } from "../helpers/store-observer-spy.ts";
import { SwitchStub } from "../helpers/switch-stub.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

const IN_SCOPE: ScopeFilter = { kind: "path", path: "/work/a" };
const DATABASE_PATH = "/data/omp-stash/stash.db";
const DRAFT: Draft = { id: 1, text: "a thought", origin: {} };

test("constructing it does not message its collaborators", () => {
  const { reader, notices } = makeSUT();

  expect(reader.messages).toEqual([]);
  expect(notices.messages).toEqual([]);
});

test("auto turns auto-restore on when it is off and says so", async () => {
  const { sut, autoRestore, notices } = makeSUT({ on: false });

  await sut.run("auto");

  expect(autoRestore.isOn()).toBe(true);
  expect(notices.messages).toEqual(["autoRestore true"]);
});

test("auto turns auto-restore off when it is on and says so", async () => {
  const { sut, autoRestore, notices } = makeSUT({ on: true });

  await sut.run("auto");

  expect(autoRestore.isOn()).toBe(false);
  expect(notices.messages).toEqual(["autoRestore false"]);
});

test("auto tells the observer that the state changed", async () => {
  const { sut, observer } = makeSUT();

  await sut.run("auto");

  expect(observer.messages).toEqual(["changed"]);
});

test("the summary names the count in scope, the scope, auto-restore and the database path", async () => {
  const { sut, reader, notices } = makeSUT({ on: true, scope: "project", drafts: [DRAFT, DRAFT, DRAFT] });

  await sut.run("");

  expect(reader.messages).toEqual(["count path"]);
  expect(notices.messages).toEqual([
    `summary ${JSON.stringify({ count: 3, scope: "project", autoRestore: true, databasePath: DATABASE_PATH })}`,
  ]);
});

test("an unknown argument reports the usage", async () => {
  const { sut, notices } = makeSUT();

  await sut.run("whatever");

  expect(notices.messages).toEqual(["usage"]);
});

test("an argument with surrounding spaces is read as that argument", async () => {
  const { sut, autoRestore } = makeSUT({ on: false });

  await sut.run(" auto ");

  expect(autoRestore.isOn()).toBe(true);
});

class CommandNoticesSpy implements CommandNotices {
  readonly messages: string[] = [];

  autoRestore(on: boolean): void {
    this.messages.push(`autoRestore ${on}`);
  }

  summary(summary: { count: number; scope: Scope; autoRestore: boolean; databasePath: string }): void {
    this.messages.push(`summary ${JSON.stringify(summary)}`);
  }

  usage(): void {
    this.messages.push("usage");
  }
}

function makeSUT({ on = false, scope = "path" as Scope, drafts = [] as Draft[] } = {}) {
  const autoRestore = new SwitchStub(on);
  const observer = new StoreObserverSpy();
  const settings = new SettingsStub({ scope });
  const reader = new DraftReaderSpy(drafts);
  const filter = new CurrentScopeStub(IN_SCOPE);
  const path = new StashPathStub(DATABASE_PATH);
  const notices = new CommandNoticesSpy();
  const sut = new StashCommand(autoRestore, observer, settings, reader, filter, path, notices);
  trackForMemoryLeaks(sut, "StashCommand");
  trackForMemoryLeaks(autoRestore, "SwitchStub");
  trackForMemoryLeaks(observer, "StoreObserverSpy");
  trackForMemoryLeaks(settings, "SettingsStub");
  trackForMemoryLeaks(reader, "DraftReaderSpy");
  trackForMemoryLeaks(filter, "CurrentScopeStub");
  trackForMemoryLeaks(path, "StashPathStub");
  trackForMemoryLeaks(notices, "CommandNoticesSpy");
  return { sut, autoRestore, observer, reader, notices };
}
