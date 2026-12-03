import { Database as BunHandle } from "bun:sqlite";
import { BunDatabase } from "../../src/database/bun-database.ts";
import type { Schema } from "../../src/database/schema.ts";
import { trackForMemoryLeaks } from "./track-for-memory-leaks.ts";

export function memoryDatabase(schema?: Schema, encoding?: string) {
  const handle = new BunHandle(":memory:");
  if (encoding) handle.run(`PRAGMA encoding = '${encoding}'`);
  const database = new BunDatabase(handle);
  schema?.ensure(database);
  trackForMemoryLeaks(handle, "Database");
  trackForMemoryLeaks(database, "BunDatabase");
  return { handle, database };
}
