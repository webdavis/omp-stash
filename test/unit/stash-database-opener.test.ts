import { afterEach, expect, test } from "bun:test";
import { Database as BunHandle } from "bun:sqlite";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { BunDatabase } from "../../src/bun-database.ts";
import type { Database } from "../../src/database.ts";
import type { Schema } from "../../src/schema.ts";
import type { Sleeper } from "../../src/sleeper.ts";
import { StashDatabaseOpener } from "../../src/stash-database-opener.ts";
import type { StashFile } from "../../src/stash-file.ts";
import { UserVersionSchema } from "../../src/user-version-schema.ts";
import { DatabaseSpy } from "../helpers/database-spy.ts";
import { SetupNoticesSpy } from "../helpers/setup-notices-spy.ts";
import { StashPathStub } from "../helpers/stash-path-stub.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

const UNOPENABLE_PATH = "/nonexistent-omp-stash-folder/stash.db";
const SET_WAL = "PRAGMA journal_mode=WAL";
const SET_BUSY_TIMEOUT = "PRAGMA busy_timeout=5000";

const folders: string[] = [];
const connected: Database[] = [];

afterEach(() => {
  for (const database of connected.splice(0)) {
    try {
      database.close();
    } catch {}
  }
  for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true });
});

test("constructing it touches neither the file nor its collaborators", () => {
  const { log, sleeper, notices } = makeSUT();

  expect(log).toEqual([]);
  expect(sleeper.messages).toEqual([]);
  expect(notices.messages).toEqual([]);
});

test("prepares the file before it connects to it", () => {
  const path = scratchPath();
  const { sut, log } = makeSUT({ path });

  sut.open();

  expect(log).toEqual([`prepare ${path}`, `connect ${path}`]);
});

test("opens the path it was given", () => {
  const { sut } = makeSUT({ path: UNOPENABLE_PATH });

  const attempt = () => sut.open();

  expect(attempt).toThrow(expect.objectContaining({ code: "SQLITE_CANTOPEN" }));
});

test("returns the database it connected to", () => {
  const { sut } = makeSUT();

  const opened = sut.open();

  expect(opened).toBe(connected[0]!);
});

test("switches to WAL when the database is not in it", () => {
  const { sut } = makeSUT();

  const opened = sut.open();

  expect(opened.all("PRAGMA journal_mode")).toEqual([{ journal_mode: "wal" }]);
});

test("leaves WAL alone when the database is in it", () => {
  const database = databaseSpy("wal");
  const { sut } = makeSUT({ connections: [database] });

  sut.open();

  expect(database.messages).not.toContain(SET_WAL);
});

test("fails when the database cannot switch to WAL", () => {
  const { sut } = makeSUT({ path: ":memory:" });

  expect(() => sut.open()).toThrow("the database stayed in memory mode");
});

test("closes the handle when a setting fails", () => {
  const { sut } = makeSUT({ path: ":memory:" });

  expect(() => sut.open()).toThrow();
  expect(() => connected[0]!.dataVersion()).toThrow();
});

test("sets synchronous to NORMAL", () => {
  const { sut } = makeSUT();

  const opened = sut.open();

  expect(opened.all("PRAGMA synchronous")).toEqual([{ synchronous: 1 }]);
});

test("sets a 5000 ms lock wait", () => {
  const { sut } = makeSUT();

  const opened = sut.open();

  expect(opened.all("PRAGMA busy_timeout")).toEqual([{ timeout: 5000 }]);
});

test("sets the lock wait before it switches to WAL", () => {
  const database = databaseSpy("delete");
  const { sut } = makeSUT({ connections: [database] });

  sut.open();

  expect(database.messages.indexOf(SET_BUSY_TIMEOUT)).toBeLessThan(database.messages.indexOf(SET_WAL));
});

test("turns secure_delete on", () => {
  const { sut } = makeSUT();

  const opened = sut.open();

  expect(opened.all("PRAGMA secure_delete")).toEqual([{ secure_delete: 1 }]);
});

test("a new database is migrated and stays writable", () => {
  const { sut, notices } = makeSUT();

  const opened = sut.open();

  expect(opened.all("PRAGMA user_version")).toEqual([{ user_version: 1 }]);
  expect(opened.all("PRAGMA query_only")).toEqual([{ query_only: 0 }]);
  expect(notices.messages).toEqual([]);
});

test("a newer database is made read only", () => {
  const { sut } = makeSUT({ path: newerDatabasePath() });

  const opened = sut.open();

  expect(opened.all("PRAGMA query_only")).toEqual([{ query_only: 1 }]);
});

test("a newer database is reported through the notices", () => {
  const { sut, notices } = makeSUT({ path: newerDatabasePath() });

  sut.open();

  expect(notices.messages).toEqual(["databaseNewer"]);
});

test("the handle is closed when migrating fails", () => {
  const { sut } = makeSUT({ schema: new FailingSchemaStub(new Error("migration failed")) });

  expect(() => sut.open()).toThrow("migration failed");
  expect(() => connected[0]!.dataVersion()).toThrow();
});

test("a busy open is retried after a pause", () => {
  const { sut, sleeper } = makeSUT({ connections: [busy(1)] });

  const opened = sut.open();

  expect(opened).toBe(connected[0]!);
  expect(sleeper.messages).toEqual([100]);
});

test("a busy open is retried after 100 ms, then 200, then 400", () => {
  const { sut, sleeper } = makeSUT({ connections: [busy(1), busy(2), busy(3)] });

  sut.open();

  expect(sleeper.messages).toEqual([100, 200, 400]);
});

test("a lock while it sets up the database closes that handle and retries on a new one", () => {
  const locked = new DatabaseSpy({
    answers: { "PRAGMA journal_mode": [{ journal_mode: "delete" }] },
    failure: { code: "SQLITE_BUSY" },
    failOn: SET_WAL,
  });
  const { sut, sleeper } = makeSUT({ connections: [locked] });

  const opened = sut.open();

  expect(opened).toBe(connected[1]!);
  expect(locked.messages.at(-1)).toBe("close");
  expect(sleeper.messages).toEqual([100]);
});

test("four busy opens in a row throw the last error", () => {
  const { sut, log } = makeSUT({ connections: [busy(1), busy(2), busy(3), busy(4)] });

  expect(() => sut.open()).toThrow("busy 4");
  expect(log.filter((message) => message.startsWith("connect"))).toHaveLength(4);
});

test("an error that is not busy is thrown at once", () => {
  const { sut, log, sleeper } = makeSUT({ connections: [new Error("cannot open")] });

  expect(() => sut.open()).toThrow("cannot open");
  expect(log.filter((message) => message.startsWith("connect"))).toHaveLength(1);
  expect(sleeper.messages).toEqual([]);
});

class StashFileSpy implements StashFile {
  constructor(private readonly log: string[]) {}

  prepare(path: string): void {
    this.log.push(`prepare ${path}`);
  }
}

class SleeperSpy implements Sleeper {
  readonly messages: number[] = [];

  sleep(milliseconds: number): void {
    this.messages.push(milliseconds);
  }
}

class FailingSchemaStub implements Schema {
  constructor(private readonly error: Error) {}

  ensure(): "current" | "newer" {
    throw this.error;
  }
}

function busy(attempt: number): Error {
  return Object.assign(new Error(`busy ${attempt}`), { code: "SQLITE_BUSY" });
}

function databaseSpy(mode: string): DatabaseSpy {
  return new DatabaseSpy({
    answers: {
      "PRAGMA journal_mode": [{ journal_mode: mode }],
      [SET_WAL]: [{ journal_mode: "wal" }],
      "PRAGMA user_version": [{ user_version: 1 }],
    },
  });
}

function scratchPath(): string {
  const folder = mkdtempSync(join(tmpdir(), "omp-stash-opener-"));
  folders.push(folder);
  return join(folder, "stash.db");
}

function newerDatabasePath(): string {
  const path = scratchPath();
  const handle = new BunHandle(path);
  handle.run("PRAGMA user_version = 99");
  handle.close();
  return path;
}

function makeSUT({
  path = scratchPath(),
  schema = new UserVersionSchema(),
  connections = [],
}: { path?: string; schema?: Schema; connections?: (Database | Error)[] } = {}) {
  const log: string[] = [];
  const file = new StashFileSpy(log);
  const sleeper = new SleeperSpy();
  const notices = new SetupNoticesSpy();
  const connect = (target: string): Database => {
    log.push(`connect ${target}`);
    const outcome = connections.shift() ?? new BunDatabase(new BunHandle(target));
    if (outcome instanceof Error) throw outcome;
    connected.push(outcome);
    return outcome;
  };
  const stashPath = new StashPathStub(path);
  const sut = new StashDatabaseOpener(stashPath, file, schema, sleeper, notices, connect);
  trackForMemoryLeaks(sut, "StashDatabaseOpener");
  trackForMemoryLeaks(stashPath, "StashPathStub");
  trackForMemoryLeaks(file, "StashFileSpy");
  trackForMemoryLeaks(sleeper, "SleeperSpy");
  trackForMemoryLeaks(notices, "SetupNoticesSpy");
  return { sut, log, sleeper, notices };
}
