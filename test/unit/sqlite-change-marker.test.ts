import { expect, test } from "bun:test";
import { SqliteChangeMarker } from "../../src/sqlite-change-marker.ts";
import { DatabaseSpy } from "../helpers/database-spy.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not message the database", () => {
  const { database } = makeSpiedSUT();

  expect(database.messages).toEqual([]);
});

test("the change marker is the database's data version", () => {
  const { sut } = makeSpiedSUT();

  const marker = sut.changeMarker();

  expect(marker).toBe(42);
});

function makeSpiedSUT() {
  const database = new DatabaseSpy();
  const sut = new SqliteChangeMarker(database);
  trackForMemoryLeaks(sut, "SqliteChangeMarker");
  trackForMemoryLeaks(database, "DatabaseSpy");
  return { sut, database };
}
