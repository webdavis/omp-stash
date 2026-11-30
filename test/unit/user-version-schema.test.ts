import { Database } from "bun:sqlite";
import { expect, test } from "bun:test";
import { BunDatabase } from "../../src/bun-database.ts";
import type { SqlRunner } from "../../src/sql-runner.ts";
import { UserVersionSchema } from "../../src/user-version-schema.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not touch a database", () => {
  expect(() => makeSUT()).not.toThrow();
});

test("an empty database gets the table, the index and version 1", () => {
  const { sut, handle, database } = makeSUT();

  sut.ensure(database);

  expect(namesOf(handle, "table")).toEqual(["drafts"]);
  expect(namesOf(handle, "index")).toEqual(["drafts_path"]);
  expect(versionOf(handle)).toBe(1);
});

test("a database already at version 1 is left alone", () => {
  const { sut, handle, database } = makeSUT();
  handle.run("create table drafts (text text)");
  handle.run("PRAGMA user_version = 1");

  const result = sut.ensure(database);

  expect(result).toBe("current");
  expect(namesOf(handle, "index")).toEqual([]);
});

test("a database from a newer version is reported newer and left alone", () => {
  const { sut, handle, database } = makeSUT();
  handle.run("PRAGMA user_version = 2");

  const result = sut.ensure(database);

  expect(result).toBe("newer");
  expect(namesOf(handle, "table")).toEqual([]);
  expect(versionOf(handle)).toBe(2);
});

test("the steps run in one transaction", () => {
  const { sut, runner } = makeSpiedSUT(0);

  sut.ensure(runner);

  const steps = runner.messages.filter((message) => message.includes(" run "));
  expect(steps).toHaveLength(3);
  expect(steps.every((message) => message.startsWith("inside"))).toBe(true);
});

test("the write lock is taken before the version is read", () => {
  const { sut, runner } = makeSpiedSUT(1);

  sut.ensure(runner);

  expect(runner.messages).toEqual(["inside all PRAGMA user_version"]);
});

class SqlRunnerSpy implements SqlRunner {
  readonly messages: string[] = [];
  private depth = 0;

  constructor(private readonly version: number) {}

  run(sql: string): void {
    this.messages.push(`${this.where()} run ${sql}`);
  }

  all<Row>(sql: string): Row[] {
    this.messages.push(`${this.where()} all ${sql}`);
    return [{ user_version: this.version }] as Row[];
  }

  inTransaction<Result>(work: () => Result): Result {
    this.depth += 1;
    try {
      return work();
    } finally {
      this.depth -= 1;
    }
  }

  private where(): string {
    return this.depth > 0 ? "inside" : "outside";
  }
}

function makeSUT() {
  const handle = new Database(":memory:");
  const database = new BunDatabase(handle);
  const sut = new UserVersionSchema();
  trackForMemoryLeaks(sut, "UserVersionSchema");
  trackForMemoryLeaks(handle, "Database");
  trackForMemoryLeaks(database, "BunDatabase");
  return { sut, handle, database };
}

function makeSpiedSUT(version: number) {
  const runner = new SqlRunnerSpy(version);
  const sut = new UserVersionSchema();
  trackForMemoryLeaks(sut, "UserVersionSchema");
  trackForMemoryLeaks(runner, "SqlRunnerSpy");
  return { sut, runner };
}

function namesOf(handle: Database, type: string): string[] {
  const rows = handle.query("select name from sqlite_master where type = ?").all(type) as { name: string }[];
  return rows.map(({ name }) => name).filter((name) => !name.startsWith("sqlite_"));
}

function versionOf(handle: Database): number {
  return (handle.query("PRAGMA user_version").get() as { user_version: number }).user_version;
}
