import { expect, test } from "bun:test";
import { SqliteChangeMarker } from "../../src/sqlite-change-marker.ts";
import { DatabaseSpy } from "../helpers/database-spy.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not message the database", () => {
  const { database } = makeSpiedSUT(42);

  expect(database.messages).toEqual([]);
});

test("the change marker is the database's data version", () => {
  const { sut } = makeSpiedSUT(42);

  const marker = sut.changeMarker();

  expect(marker).toBe(42);
});

function makeSpiedSUT(dataVersion: number) {
  const database = new DatabaseSpy({ dataVersion });
  const sut = new SqliteChangeMarker(database);
  trackForMemoryLeaks(sut, "SqliteChangeMarker");
  trackForMemoryLeaks(database, "DatabaseSpy");
  return { sut, database };
}
