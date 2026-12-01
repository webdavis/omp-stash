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

test("two writers that each keep stashing until the other has stashed a thousand lose no draft", async () => {
  const databasePath = scratchDatabasePath();
  const { reader, database } = openStack(databasePath);
  closeAfterTest(database);
  reader.count(EVERYTHING);
  const draftsEach = 1000;

  const results = await runChildren([
    ["stash", databasePath, "left", "right", String(draftsEach)],
    ["stash", databasePath, "right", "left", String(draftsEach)],
  ]);

  expect(results.map((result) => result.exitCode)).toEqual([0, 0]);
  const [left, right] = results.map((result) => JSON.parse(result.output) as { stashed: number; failed: number });
  expect([left.failed, right.failed]).toEqual([0, 0]);
  expect(Math.min(left.stashed, right.stashed)).toBeGreaterThanOrEqual(draftsEach);
  const texts = reader.list(EVERYTHING).map((draft) => draft.text);
  expect(texts).toHaveLength(left.stashed + right.stashed);
  expect(new Set(texts).size).toBe(texts.length);
});
