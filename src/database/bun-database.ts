import type { Database as BunHandle, SQLQueryBindings } from "bun:sqlite";
import type { Database } from "./database.ts";

export class BunDatabase implements Database {
  constructor(private readonly handle: Pick<BunHandle, "run" | "query" | "close">) {}

  run(sql: string, params: unknown[] = []): void {
    this.handle.run(sql, params as SQLQueryBindings[]);
  }

  all<Row>(sql: string, params: unknown[] = []): Row[] {
    return this.handle.query(sql).all(...(params as SQLQueryBindings[])) as Row[];
  }

  inTransaction<Result>(work: () => Result): Result {
    this.run("BEGIN IMMEDIATE");
    try {
      const result = work();
      this.run("COMMIT");
      return result;
    } catch (error) {
      this.run("ROLLBACK");
      throw error;
    }
  }

  dataVersion(): number {
    const row = this.handle.query("PRAGMA data_version").get() as { data_version: number };
    return row.data_version;
  }

  close(): void {
    this.handle.close();
  }
}
