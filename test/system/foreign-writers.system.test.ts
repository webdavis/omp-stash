import { expect, test } from "bun:test";
import type { ScopeFilter } from "../../src/scope.ts";
import { closeAfterTest, scratchDatabasePath } from "./support/scratch.ts";
import { openStack } from "./support/stack.ts";

const EVERYTHING: ScopeFilter = { kind: "all" };
const LOCK_WAIT_SECONDS = 5;

function listAfterForeignInsert(insert: (databasePath: string) => void) {
  const databasePath = scratchDatabasePath();
  const { store, database } = openStack(databasePath);
  closeAfterTest(database);
  store.count(EVERYTHING);

  insert(databasePath);

  return store.list(EVERYTHING);
}

function succeeds(command: string[]): void {
  const result = Bun.spawnSync(command, { stdout: "pipe", stderr: "pipe" });
  expect(result.stderr.toString()).toBe("");
  expect(result.exitCode).toBe(0);
}

test.skipIf(!Bun.which("sqlite3"))("a row with only text inserted by the sqlite3 command shows", () => {
  const drafts = listAfterForeignInsert((databasePath) =>
    succeeds(["sqlite3", databasePath, ".timeout 5000", "insert into drafts (text) values ('from sqlite3')"]),
  );

  expect(drafts).toMatchObject([{ text: "from sqlite3", origin: {} }]);
});
