import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach } from "bun:test";
import type { Database } from "../../../src/database/database.ts";

const folders: string[] = [];
const databases: Database[] = [];

afterEach(() => {
  for (const database of databases.splice(0)) {
    try {
      database.close();
    } catch {}
  }
  for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true });
});

export function scratchDatabasePath(): string {
  const folder = mkdtempSync(join(tmpdir(), "omp-stash-"));
  folders.push(folder);
  return join(folder, "data", "omp-stash", "stash.db");
}

export function closeAfterTest(database: Database): Database {
  databases.push(database);
  return database;
}
