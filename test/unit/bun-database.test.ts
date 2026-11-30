import { Database } from "bun:sqlite";
import { expect, test } from "bun:test";
import { BunDatabase } from "../../src/bun-database.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not run any statement", () => {
  const { handle } = makeSUT();

  expect(handle.statements).toEqual([]);
});

test("run executes a statement", () => {
  const { sut, handle } = makeSUT();

  sut.run("create table numbers (value integer)");
  sut.run("insert into numbers (value) values (?)", [7]);

  expect(handle.query("select value from numbers").all()).toEqual([{ value: 7 }]);
});

test("all returns rows", () => {
  const { sut } = makeSUT();
  sut.run("create table numbers (value integer)");
  sut.run("insert into numbers (value) values (1), (2), (3)");

  const rows = sut.all<{ value: number }>("select value from numbers where value > ? order by value", [1]);

  expect(rows).toEqual([{ value: 2 }, { value: 3 }]);
});

test("inTransaction commits when the work returns", () => {
  const { sut, handle } = makeSUT();
  sut.run("create table numbers (value integer)");

  const result = sut.inTransaction(() => {
    sut.run("insert into numbers (value) values (5)");
    return "done";
  });

  expect(result).toBe("done");
  expect(handle.inTransaction).toBe(false);
  expect(handle.query("select value from numbers").all()).toEqual([{ value: 5 }]);
});

test("inTransaction rolls back when the work throws", () => {
  const { sut, handle } = makeSUT();
  sut.run("create table numbers (value integer)");

  const attempt = () =>
    sut.inTransaction(() => {
      sut.run("insert into numbers (value) values (5)");
      throw new Error("work failed");
    });

  expect(attempt).toThrow("work failed");
  expect(handle.inTransaction).toBe(false);
  expect(handle.query("select value from numbers").all()).toEqual([]);
});

test("inTransaction takes the write lock first", () => {
  const { sut, handle } = makeSUT();
  sut.run("create table numbers (value integer)");
  handle.statements.length = 0;

  sut.inTransaction(() => sut.run("insert into numbers (value) values (5)"));

  expect(handle.statements[0]).toBe("BEGIN IMMEDIATE");
});

test("dataVersion reads the pragma", () => {
  const { sut, handle } = makeSUT();

  const version = sut.dataVersion();

  expect(version).toBe((handle.query("PRAGMA data_version").get() as { data_version: number }).data_version);
});

test("close closes the handle", () => {
  const { sut, handle } = makeSUT();

  sut.close();

  expect(() => handle.query("select 1").all()).toThrow();
});

class RecordingHandle extends Database {
  readonly statements: string[] = [];

  constructor() {
    super(":memory:");
  }

  override run(sql: string, ...bindings: never[]) {
    this.statements.push(sql);
    return super.run(sql, ...bindings);
  }
}

function makeSUT() {
  const handle = new RecordingHandle();
  const sut = new BunDatabase(handle);
  trackForMemoryLeaks(sut, "BunDatabase");
  trackForMemoryLeaks(handle, "RecordingHandle");
  return { sut, handle };
}
