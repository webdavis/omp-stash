import { existsSync, unlinkSync } from "node:fs";
import { expect, test } from "bun:test";
import type { ScopeFilter } from "../../src/draft/scope.ts";
import { makeSUT } from "./support/make-sut.ts";

const EVERYTHING: ScopeFilter = { kind: "all" };

test("a draft added on one connection is listed by a second", () => {
  const first = makeSUT();
  const second = makeSUT(first.databasePath);

  first.writer.add({ text: "shared", origin: {} });

  expect(second.reader.list(EVERYTHING).map((draft) => draft.text)).toEqual(["shared"]);
});

test("the data version moves when another connection commits and not on the connection's own commit", () => {
  const watcher = makeSUT();
  const other = makeSUT(watcher.databasePath);
  const before = watcher.marker.changeMarker();

  watcher.writer.add({ text: "own", origin: {} });
  const afterOwn = watcher.marker.changeMarker();
  other.writer.add({ text: "other", origin: {} });
  const afterOther = watcher.marker.changeMarker();

  expect(afterOwn).toBe(before);
  expect(afterOther).not.toBe(afterOwn);
});

test("closing and reopening keeps the stack", () => {
  const first = makeSUT();
  first.writer.add({ text: "one", origin: {} });
  first.writer.add({ text: "two", origin: {} });
  first.database.close();

  const second = makeSUT(first.databasePath);

  expect(second.reader.list(EVERYTHING).map((draft) => draft.text)).toEqual(["two", "one"]);
});

test("deleting the file under an open connection leaves the next call opening a new, empty database", () => {
  const { writer, reader, databasePath } = makeSUT();
  writer.add({ text: "doomed", origin: {} });
  for (const suffix of ["", "-wal", "-shm"]) if (existsSync(databasePath + suffix)) unlinkSync(databasePath + suffix);

  const drafts = reader.list(EVERYTHING);

  expect(drafts).toEqual([]);
  expect(existsSync(databasePath)).toBe(true);
});
