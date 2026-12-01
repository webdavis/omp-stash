import { Database as BunHandle } from "bun:sqlite";
import { expect, test } from "bun:test";
import { BunDatabase } from "../../src/bun-database.ts";
import type { NewDraft, Origin } from "../../src/draft.ts";
import { SqliteDraftWriter } from "../../src/sqlite-draft-writer.ts";
import { UserVersionSchema } from "../../src/user-version-schema.ts";
import { DatabaseSpy } from "../helpers/database-spy.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not message the database", () => {
  const { database } = makeSpiedSUT();

  expect(database.messages).toEqual([]);
});

test("add returns the new id", () => {
  const { sut } = makeSUT();

  const first = sut.add(draftOf("one"));
  const second = sut.add(draftOf("two"));

  expect(first).toEqual({ stashed: 1 });
  expect(second).toEqual({ stashed: 2 });
});

test("remove deletes the rows", () => {
  const { sut, handle } = makeSUT();
  sut.add(draftOf("one"));
  sut.add(draftOf("two"));
  sut.add(draftOf("three"));

  const result = sut.remove([1, 3]);

  expect(result).toEqual({ removed: 2 });
  expect(handle.query("SELECT text FROM drafts").all()).toEqual([{ text: "two" }]);
});

test("add over the cap is reported rejected", () => {
  const { sut } = makeSUT();

  const result = sut.add(draftOf("x".repeat(1_000_001)));

  expect(result).toEqual({ failed: "rejected" });
});

test("add on a locked database is reported locked", () => {
  const { sut } = makeSpiedSUT({ code: "SQLITE_BUSY" });

  const result = sut.add(draftOf("waiting"));

  expect(result).toEqual({ failed: "locked" });
});

test("add on a read-only database is reported read-only", () => {
  const { sut } = makeSpiedSUT({ code: "SQLITE_READONLY" });

  const result = sut.add(draftOf("waiting"));

  expect(result).toEqual({ failed: "read-only" });
});

test("any other failure is reported unavailable", () => {
  const { sut } = makeSpiedSUT({ code: "SQLITE_IOERR_VNODE" });

  const result = sut.add(draftOf("waiting"));

  expect(result).toEqual({ failed: "unavailable" });
});

test("remove on a locked database is reported locked", () => {
  const { sut } = makeSpiedSUT({ code: "SQLITE_LOCKED" });

  const result = sut.remove([1]);

  expect(result).toEqual({ failed: "locked" });
});

function makeSUT() {
  const handle = new BunHandle(":memory:");
  const database = new BunDatabase(handle);
  const schema = new UserVersionSchema();
  schema.ensure(database);
  const sut = new SqliteDraftWriter(database);
  trackForMemoryLeaks(sut, "SqliteDraftWriter");
  trackForMemoryLeaks(handle, "BunHandle");
  trackForMemoryLeaks(database, "BunDatabase");
  trackForMemoryLeaks(schema, "UserVersionSchema");
  return { sut, handle };
}

function makeSpiedSUT(failure?: { code: string }) {
  const database = new DatabaseSpy({ failure });
  const sut = new SqliteDraftWriter(database);
  trackForMemoryLeaks(sut, "SqliteDraftWriter");
  trackForMemoryLeaks(database, "DatabaseSpy");
  return { sut, database };
}

function draftOf(text: string, origin: Origin = {}): NewDraft {
  return { text, origin };
}
