import { expect, test } from "bun:test";
import { ConfiguredDatabaseOpener } from "../../src/configured-database-opener.ts";
import { DatabaseOpenerStub } from "../helpers/database-opener-stub.ts";
import { DatabaseSpy } from "../helpers/database-spy.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

const READ_MODE = "PRAGMA journal_mode";
const SET_WAL = "PRAGMA journal_mode=WAL";

test("constructing it does not open the database", () => {
  const { opener } = makeSUT();

  expect(opener.opened).toBe(0);
});

test("switches to WAL when the database is not in it", () => {
  const { sut, database } = makeSUT({ mode: "delete" });

  sut.open();

  expect(database.messages).toContain(SET_WAL);
});

test("leaves WAL alone when the database is in it", () => {
  const { sut, database } = makeSUT({ mode: "wal" });

  sut.open();

  expect(database.messages).not.toContain(SET_WAL);
});

test("fails when the database cannot switch to WAL", () => {
  const { sut } = makeSUT({ mode: "delete", switchesTo: "delete" });

  expect(() => sut.open()).toThrow("the database stayed in delete mode");
});

test("sets synchronous to NORMAL", () => {
  const { sut, database } = makeSUT();

  sut.open();

  expect(database.messages).toContain("PRAGMA synchronous=NORMAL");
});

test("sets a 5000 ms lock wait", () => {
  const { sut, database } = makeSUT();

  sut.open();

  expect(database.messages).toContain("PRAGMA busy_timeout=5000");
});

test("sets the lock wait before it switches to WAL", () => {
  const { sut, database } = makeSUT({ mode: "delete" });

  sut.open();

  expect(database.messages.indexOf("PRAGMA busy_timeout=5000")).toBeLessThan(database.messages.indexOf(SET_WAL));
});

test("turns secure_delete on", () => {
  const { sut, database } = makeSUT();

  sut.open();

  expect(database.messages).toContain("PRAGMA secure_delete=ON");
});

test("closes the handle when a setting fails", () => {
  const { sut, database } = makeSUT({ failOn: "synchronous" });

  expect(() => sut.open()).toThrow("database failed");
  expect(database.messages).toContain("close");
});

test("returns the database it opened", () => {
  const { sut, database } = makeSUT();

  const opened = sut.open();

  expect(opened).toBe(database);
});

function makeSUT({
  mode = "delete",
  failOn,
  switchesTo = "wal",
}: { mode?: string; failOn?: string; switchesTo?: string } = {}) {
  const database = new DatabaseSpy({
    failure: failOn ? { code: "SQLITE_ERROR" } : undefined,
    failOn,
    answers: { [READ_MODE]: [{ journal_mode: mode }], [SET_WAL]: [{ journal_mode: switchesTo }] },
  });
  const opener = new DatabaseOpenerStub(database);
  const sut = new ConfiguredDatabaseOpener(opener);
  trackForMemoryLeaks(sut, "ConfiguredDatabaseOpener");
  trackForMemoryLeaks(opener, "DatabaseOpenerStub");
  trackForMemoryLeaks(database, "DatabaseSpy");
  return { sut, opener, database };
}
