import { expect, test } from "bun:test";
import { CheckpointingDatabase } from "../../../src/database/checkpointing-database.ts";
import { DatabaseSpy } from "../../helpers/database-spy.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

const CHECKPOINT = "PRAGMA wal_checkpoint(PASSIVE)";
const FAILING_CHECKPOINT = { failure: { code: "SQLITE_BUSY" }, failOn: CHECKPOINT };

test("constructing it does not message the database", () => {
  const { database } = makeSUT(2);

  expect(database.messages).toEqual([]);
});

test("calls pass through", () => {
  const { sut, database } = makeSUT(100);

  sut.run("insert");
  const rows = sut.all("select rows");
  const result = sut.inTransaction(() => "worked");
  const version = sut.dataVersion();
  sut.close();

  expect(rows).toEqual([{ value: 1 }]);
  expect(result).toBe("worked");
  expect(version).toBe(42);
  expect(database.messages).toEqual(["insert", "select rows", "begin", "end", "dataVersion", "close"]);
});

test("a checkpoint runs after N writes", () => {
  const { sut, database } = makeSUT(2);

  sut.run("first");
  sut.run("second");

  expect(database.messages).toEqual(["first", "second", CHECKPOINT]);
});

test("reads do not count", () => {
  const { sut, database } = makeSUT(2);

  sut.all("select rows");
  sut.all("select rows");
  sut.dataVersion();
  sut.run("only write");

  expect(database.messages).not.toContain(CHECKPOINT);
});

test("the count starts again after a checkpoint", () => {
  const { sut, database } = makeSUT(2);

  for (const sql of ["a", "b", "c"]) sut.run(sql);

  expect(database.messages).toEqual(["a", "b", CHECKPOINT, "c"]);
});

test("a checkpoint waits for the transaction to end", () => {
  const { sut, database } = makeSUT(1);

  sut.inTransaction(() => {
    sut.run("a");
    sut.run("b");
  });

  expect(database.messages).toEqual(["begin", "a", "b", "end", CHECKPOINT]);
});

test("a transaction whose checkpoint fails still returns its result", () => {
  const { sut } = makeSUT(1, FAILING_CHECKPOINT);

  const result = sut.inTransaction(() => {
    sut.run("a");
    return "saved";
  });

  expect(result).toBe("saved");
});

test("a failed checkpoint is tried again on the next write", () => {
  const { sut, database } = makeSUT(2, FAILING_CHECKPOINT);

  for (const sql of ["a", "b", "c"]) sut.run(sql);

  expect(database.messages).toEqual(["a", "b", CHECKPOINT, "c", CHECKPOINT]);
});

test("a transaction that fails is not checkpointed and its own error reaches the caller", () => {
  const { sut, database } = makeSUT(1);

  const attempt = () =>
    sut.inTransaction(() => {
      sut.run("a");
      throw new Error("transaction failed");
    });

  expect(attempt).toThrow("transaction failed");
  expect(database.messages).toEqual(["begin", "a", "end"]);
});

test("a nested transaction leaves the checkpoint to the outermost transaction", () => {
  const { sut, database } = makeSUT(1);

  sut.inTransaction(() => {
    sut.inTransaction(() => sut.run("a"));
    sut.run("b");
  });

  expect(database.messages).toEqual(["begin", "begin", "a", "end", "b", "end", CHECKPOINT]);
});

test("writes in a transaction that fails do not count toward the next checkpoint", () => {
  const { sut, database } = makeSUT(2);

  try {
    sut.inTransaction(() => {
      sut.run("a");
      throw new Error("transaction failed");
    });
  } catch {}
  sut.run("b");

  expect(database.messages).toEqual(["begin", "a", "end", "b"]);
});

function makeSUT(writesPerCheckpoint: number, failure: { failure?: { code: string }; failOn?: string } = {}) {
  const database = new DatabaseSpy({ answers: { "select rows": [{ value: 1 }] }, dataVersion: 42, ...failure });
  const sut = new CheckpointingDatabase(database, writesPerCheckpoint);
  trackForMemoryLeaks(sut, "CheckpointingDatabase");
  trackForMemoryLeaks(database, "DatabaseSpy");
  return { sut, database };
}
