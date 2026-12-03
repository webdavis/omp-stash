import type { Database } from "bun:sqlite";
import { expect, test } from "bun:test";
import { UserVersionSchema } from "../../../src/database/user-version-schema.ts";
import { DatabaseSpy } from "../../helpers/database-spy.ts";
import { memoryDatabase } from "../../helpers/memory-database.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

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

test.each([
  ["at the start", "\0draft"],
  ["in the middle", "dr\0aft"],
])("an insert of a text with a NUL character %s is refused", (_, text) => {
  const { sut, handle, database } = makeSUT();
  sut.ensure(database);

  const insert = () => handle.run("insert into drafts (text) values (?)", [text]);

  expect(insert).toThrow("CHECK constraint failed");
});

test.each([
  ["an insert", "insert into drafts (text) values (X'41FF42')"],
  ["an update", "update drafts set text = cast(text as blob)"],
])("%s of a text as a blob is refused", (_, statement) => {
  const { sut, handle, database } = makeSUT();
  sut.ensure(database);
  handle.run("insert into drafts (text) values (cast(X'41FF42' as text))");

  const write = () => handle.run(statement);

  expect(write).toThrow("CHECK constraint failed");
});

test("the steps run in one transaction", () => {
  const { sut, runner } = makeSpiedSUT(0);

  sut.ensure(runner);

  const [begin, read, ...steps] = runner.messages;
  expect([begin, read, steps.pop()]).toEqual(["begin", "PRAGMA user_version", "end"]);
  expect(steps).toHaveLength(3);
});

test("the write lock is taken before the version is read", () => {
  const { sut, runner } = makeSpiedSUT(1);

  sut.ensure(runner);

  expect(runner.messages).toEqual(["begin", "PRAGMA user_version", "end"]);
});

function namesOf(handle: Database, type: string): string[] {
  const rows = handle.query("select name from sqlite_master where type = ?").all(type) as { name: string }[];
  return rows.map(({ name }) => name).filter((name) => !name.startsWith("sqlite_"));
}

function versionOf(handle: Database): number {
  return (handle.query("PRAGMA user_version").get() as { user_version: number }).user_version;
}

function makeSpiedSUT(version: number) {
  const runner = new DatabaseSpy({ answers: { "PRAGMA user_version": [{ user_version: version }] } });
  const sut = new UserVersionSchema();
  trackForMemoryLeaks(sut, "UserVersionSchema");
  trackForMemoryLeaks(runner, "DatabaseSpy");
  return { sut, runner };
}

function makeSUT() {
  const { handle, database } = memoryDatabase();
  const sut = new UserVersionSchema();
  trackForMemoryLeaks(sut, "UserVersionSchema");
  return { sut, handle, database };
}
