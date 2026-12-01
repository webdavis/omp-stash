import { Database } from "bun:sqlite";
import { expect, test } from "bun:test";
import { BunDatabase } from "../../src/bun-database.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not run any statement", () => {
  const { handle } = makeSUT();

  expect(handle.statements).toEqual([]);
});

test("a statement that is run changes the database", () => {
  const { sut, handle } = makeSUT();

  sut.run("create table numbers (value integer)");
  sut.run("insert into numbers (value) values (?)", [7]);

  expect(handle.query("select value from numbers").all()).toEqual([{ value: 7 }]);
});

test("a query returns its rows", () => {
  const { sut } = makeSUT();
  sut.run("create table numbers (value integer)");
  sut.run("insert into numbers (value) values (1), (2), (3)");

  const rows = sut.all<{ value: number }>("select value from numbers where value > ? order by value", [1]);

  expect(rows).toEqual([{ value: 2 }, { value: 3 }]);
});

test("a transaction commits when the work returns", () => {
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

test("a transaction rolls back when the work throws", () => {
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

test("a transaction takes the write lock before the work runs", () => {
  const { sut, handle } = makeSUT();
  sut.run("create table numbers (value integer)");
  handle.statements.length = 0;

  sut.inTransaction(() => sut.run("insert into numbers (value) values (5)"));

  expect(handle.statements[0]).toBe("BEGIN IMMEDIATE");
});

test("the data version is the one the database reports", () => {
  const { sut, handle } = makeSUT();

  const version = sut.dataVersion();

  expect(version).toBe((handle.query("PRAGMA data_version").get() as { data_version: number }).data_version);
});

test("closing closes the handle", () => {
  const { sut, handle } = makeSUT();

  sut.close();

  expect(() => handle.query("select 1").all()).toThrow();
});

class HandleSpy extends Database {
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
  const handle = new HandleSpy();
  const sut = new BunDatabase(handle);
  trackForMemoryLeaks(sut, "BunDatabase");
  trackForMemoryLeaks(handle, "HandleSpy");
  return { sut, handle };
}
