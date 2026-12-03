import { expect, test } from "bun:test";
import { SqliteChangeMarker } from "../../../src/database/sqlite-change-marker.ts";
import { DatabaseSpy } from "../../helpers/database-spy.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

test("constructing it does not message the database", () => {
  const { database } = makeSUT(42);

  expect(database.messages).toEqual([]);
});

test("the change marker is the database's data version", () => {
  const { sut } = makeSUT(42);

  const marker = sut.changeMarker();

  expect(marker).toBe(42);
});

function makeSUT(dataVersion: number) {
  const database = new DatabaseSpy({ dataVersion });
  const sut = new SqliteChangeMarker(database);
  trackForMemoryLeaks(sut, "SqliteChangeMarker");
  trackForMemoryLeaks(database, "DatabaseSpy");
  return { sut, database };
}
