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
