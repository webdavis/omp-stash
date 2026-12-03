import { Database as BunHandle } from "bun:sqlite";
import { BunDatabase } from "../../src/database/bun-database.ts";
import type { Schema } from "../../src/database/schema.ts";
import { trackForMemoryLeaks } from "./track-for-memory-leaks.ts";

export function memoryDatabase(schema?: Schema) {
  const handle = new BunHandle(":memory:");
  const database = new BunDatabase(handle);
  schema?.ensure(database);
  trackForMemoryLeaks(handle, "Database");
  trackForMemoryLeaks(database, "BunDatabase");
  return { handle, database };
}
