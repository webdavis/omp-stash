import { expect, test } from "bun:test";
import type { Sleeper } from "../../src/sleeper.ts";
import { RetryingDatabaseOpener } from "../../src/retrying-database-opener.ts";
import { DatabaseOpenerStub } from "../helpers/database-opener-stub.ts";
import { DatabaseSpy } from "../helpers/database-spy.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not message its collaborators", () => {
  const { opener, sleeper } = makeSUT(new DatabaseSpy());

  expect(opener.opened).toBe(0);
  expect(sleeper.messages).toEqual([]);
});

test("an open that works is returned at once", () => {
  const database = new DatabaseSpy();
  const { sut, opener, sleeper } = makeSUT(database);

  const opened = sut.open();

  expect(opened).toBe(database);
  expect(opener.opened).toBe(1);
  expect(sleeper.messages).toEqual([]);
});

test("a busy open is retried after a pause", () => {
  const database = new DatabaseSpy();
  const { sut, sleeper } = makeSUT(busy(1), database);

  const opened = sut.open();

  expect(opened).toBe(database);
  expect(sleeper.messages).toEqual([100]);
});

test("a busy open is retried after 100 ms, then 200, then 400", () => {
  const database = new DatabaseSpy();
  const { sut, sleeper } = makeSUT(busy(1), busy(2), busy(3), database);

  sut.open();

  expect(sleeper.messages).toEqual([100, 200, 400]);
});

test("four busy opens in a row throw the last error", () => {
  const { sut, opener } = makeSUT(busy(1), busy(2), busy(3), busy(4));

  expect(() => sut.open()).toThrow("busy 4");
  expect(opener.opened).toBe(4);
});

test("an error that is not busy is thrown at once", () => {
  const { sut, opener, sleeper } = makeSUT(new Error("cannot open"));

  expect(() => sut.open()).toThrow("cannot open");
  expect(opener.opened).toBe(1);
  expect(sleeper.messages).toEqual([]);
});

class SleeperSpy implements Sleeper {
  readonly messages: number[] = [];

  sleep(milliseconds: number): void {
    this.messages.push(milliseconds);
  }
}

function busy(attempt: number): Error {
  return Object.assign(new Error(`busy ${attempt}`), { code: "SQLITE_BUSY" });
}

function makeSUT(...outcomes: (DatabaseSpy | Error)[]) {
  const opener = new DatabaseOpenerStub(...outcomes);
  const sleeper = new SleeperSpy();
  const sut = new RetryingDatabaseOpener(opener, sleeper);
  trackForMemoryLeaks(sut, "RetryingDatabaseOpener");
  trackForMemoryLeaks(opener, "DatabaseOpenerStub");
  trackForMemoryLeaks(sleeper, "SleeperSpy");
  return { sut, opener, sleeper };
}
