import type { Database as BunHandle, SQLQueryBindings } from "bun:sqlite";
import type { SqlRunner } from "./sql-runner.ts";

export class BunDatabase implements SqlRunner {
  constructor(private readonly handle: Pick<BunHandle, "run" | "query">) {}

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
}
