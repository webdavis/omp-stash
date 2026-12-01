import { Database } from "bun:sqlite";
import { expect, test } from "bun:test";
import type { ScopeFilter } from "../../src/scope.ts";
import { runChildren } from "./support/children.ts";
import { closeAfterTest, scratchDatabasePath } from "./support/scratch.ts";
import { openStack } from "./support/stack.ts";

const EVERYTHING: ScopeFilter = { kind: "all" };
const PROCESS_COUNT = 8;

test("eight processes opening a new database at once all open it", async () => {
  const databasePath = scratchDatabasePath();

  const results = await runChildren(Array.from({ length: PROCESS_COUNT }, () => ["open", databasePath]));

  expect(results).toEqual(Array.from({ length: PROCESS_COUNT }, () => ({ exitCode: 0, output: "opened" })));
  const inspection = new Database(databasePath, { readonly: true });
  expect(inspection.query("PRAGMA journal_mode").get()).toEqual({ journal_mode: "wal" });
  inspection.close();
});

test("three processes migrating a new database all end at version 1", async () => {
  const databasePath = scratchDatabasePath();

  const results = await runChildren([0, 1, 2].map(() => ["migrate", databasePath]));

  expect(results).toEqual([0, 1, 2].map(() => ({ exitCode: 0, output: "1" })));
});

test("two writers stashing at once lose neither draft", async () => {
  const databasePath = scratchDatabasePath();
  const { reader, database } = openStack(databasePath);
  closeAfterTest(database);
  reader.count(EVERYTHING);
  const draftsPerWriter = 1000;
  const startAt = String(Date.now() + 800);

  const results = await runChildren([
    ["stash", databasePath, "left", String(draftsPerWriter), startAt],
    ["stash", databasePath, "right", String(draftsPerWriter), startAt],
  ]);

  expect(results).toEqual([
    { exitCode: 0, output: "0" },
    { exitCode: 0, output: "0" },
  ]);
  const texts = reader.list(EVERYTHING).map((draft) => draft.text);
  expect(texts).toHaveLength(2 * draftsPerWriter);
  expect(new Set(texts).size).toBe(2 * draftsPerWriter);
});
