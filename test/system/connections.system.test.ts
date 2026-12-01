import { existsSync, unlinkSync } from "node:fs";
import { expect, test } from "bun:test";
import type { ScopeFilter } from "../../src/scope.ts";
import { closeAfterTest, scratchDatabasePath } from "./support/scratch.ts";
import { openStack } from "./support/stack.ts";

const EVERYTHING: ScopeFilter = { kind: "all" };

function openClosingAfterTest(databasePath: string) {
  const stack = openStack(databasePath);
  closeAfterTest(stack.database);
  return stack;
}

test("a draft added on one connection is listed by a second", () => {
  const databasePath = scratchDatabasePath();
  const first = openClosingAfterTest(databasePath);
  const second = openClosingAfterTest(databasePath);

  first.writer.add({ text: "shared", origin: {} });

  expect(second.reader.list(EVERYTHING).map((draft) => draft.text)).toEqual(["shared"]);
});

test("the data version moves when another connection commits and not on the connection's own commit", () => {
  const databasePath = scratchDatabasePath();
  const watcher = openClosingAfterTest(databasePath);
  const other = openClosingAfterTest(databasePath);
  const before = watcher.marker.changeMarker();

  watcher.writer.add({ text: "own", origin: {} });
  const afterOwn = watcher.marker.changeMarker();
  other.writer.add({ text: "other", origin: {} });
  const afterOther = watcher.marker.changeMarker();

  expect(afterOwn).toBe(before);
  expect(afterOther).not.toBe(afterOwn);
});

test("closing and reopening keeps the stack", () => {
  const databasePath = scratchDatabasePath();
  const first = openStack(databasePath);
  first.writer.add({ text: "one", origin: {} });
  first.writer.add({ text: "two", origin: {} });
  first.database.close();

  const second = openClosingAfterTest(databasePath);

  expect(second.reader.list(EVERYTHING).map((draft) => draft.text)).toEqual(["two", "one"]);
});

test.skipIf(process.platform !== "darwin")(
  "deleting the file under an open connection leaves the next call opening a new, empty database",
  () => {
    const databasePath = scratchDatabasePath();
    const { writer, reader } = openClosingAfterTest(databasePath);
    writer.add({ text: "doomed", origin: {} });
    for (const suffix of ["", "-wal", "-shm"]) if (existsSync(databasePath + suffix)) unlinkSync(databasePath + suffix);

    const drafts = reader.list(EVERYTHING);

    expect(drafts).toEqual([]);
    expect(existsSync(databasePath)).toBe(true);
  },
);
