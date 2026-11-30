import { expect, test } from "bun:test";
import { MigratedDatabaseOpener } from "../../src/migrated-database-opener.ts";
import type { Schema } from "../../src/schema.ts";
import type { SetupNotices } from "../../src/setup-notices.ts";
import type { SqlRunner } from "../../src/sql-runner.ts";
import { DatabaseOpenerStub } from "../helpers/database-opener-stub.ts";
import { DatabaseSpy } from "../helpers/database-spy.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not message its collaborators", () => {
  const { opener, schema, notices } = makeSUT();

  expect(opener.opened).toBe(0);
  expect(schema.messages).toEqual([]);
  expect(notices.messages).toEqual([]);
});

test("a current database is returned as it is", () => {
  const { sut, database } = makeSUT("current");

  const opened = sut.open();

  expect(opened).toBe(database);
  expect(database.messages).toEqual([]);
});

test("a newer database is made read only", () => {
  const { sut, database } = makeSUT("newer");

  const opened = sut.open();

  expect(opened).toBe(database);
  expect(database.messages).toEqual(["PRAGMA query_only=1"]);
});

test("a newer database is reported through the notices", () => {
  const { sut, notices } = makeSUT("newer");

  sut.open();

  expect(notices.messages).toEqual(["databaseNewer"]);
});

test("the handle is closed when migrating fails", () => {
  const { sut, database } = makeSUT(new Error("migration failed"));

  expect(() => sut.open()).toThrow("migration failed");
  expect(database.messages).toEqual(["close"]);
});

class SchemaStub implements Schema {
  readonly messages: string[] = [];

  constructor(private readonly outcome: "current" | "newer" | Error) {}

  ensure(sql: SqlRunner): "current" | "newer" {
    this.messages.push("ensure");
    if (this.outcome instanceof Error) throw this.outcome;
    return this.outcome;
  }
}

class SetupNoticesSpy implements SetupNotices {
  readonly messages: string[] = [];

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
}

function makeSUT(outcome: "current" | "newer" | Error = "current") {
  const database = new DatabaseSpy();
  const opener = new DatabaseOpenerStub(database);
  const schema = new SchemaStub(outcome);
  const notices = new SetupNoticesSpy();
  const sut = new MigratedDatabaseOpener(opener, schema, notices);
  trackForMemoryLeaks(sut, "MigratedDatabaseOpener");
  trackForMemoryLeaks(opener, "DatabaseOpenerStub");
  trackForMemoryLeaks(schema, "SchemaStub");
  trackForMemoryLeaks(notices, "SetupNoticesSpy");
  trackForMemoryLeaks(database, "DatabaseSpy");
  return { sut, database, opener, schema, notices };
}
