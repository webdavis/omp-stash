import { expect, test } from "bun:test";
import type { ScopeFilter } from "../../src/scope.ts";
import { closeAfterTest, scratchDatabasePath } from "./support/scratch.ts";
import { openStack } from "./support/stack.ts";

const EVERYTHING: ScopeFilter = { kind: "all" };
const LOCK_WAIT_SECONDS = 5;

function listAfterForeignInsert(insert: (databasePath: string) => void) {
  const databasePath = scratchDatabasePath();
  const { reader, database } = openStack(databasePath);
  closeAfterTest(database);
  reader.count(EVERYTHING);

  insert(databasePath);

  return reader.list(EVERYTHING);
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

test.skipIf(!Bun.which("python3"))("a row with only text inserted by Python shows", () => {
  const script = [
    "import sqlite3, sys",
    `connection = sqlite3.connect(sys.argv[1], timeout=${LOCK_WAIT_SECONDS})`,
    "connection.execute('insert into drafts (text) values (?)', ('from python',))",
    "connection.commit()",
  ].join("\n");

  const drafts = listAfterForeignInsert((databasePath) => succeeds(["python3", "-c", script, databasePath]));

  expect(drafts).toMatchObject([{ text: "from python", origin: {} }]);
});

test.skipIf(!Bun.which("bun"))("a row with only text inserted by a Bun script shows", () => {
  const script = [
    'import { Database } from "bun:sqlite";',
    "const database = new Database(process.argv[1]);",
    `database.run("PRAGMA busy_timeout=${LOCK_WAIT_SECONDS * 1000}");`,
    "database.run(\"insert into drafts (text) values ('from bun')\");",
  ].join("\n");

  const drafts = listAfterForeignInsert((databasePath) => succeeds([process.execPath, "-e", script, databasePath]));

  expect(drafts).toMatchObject([{ text: "from bun", origin: {} }]);
});
