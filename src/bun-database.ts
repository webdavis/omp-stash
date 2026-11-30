import type { Database as BunHandle, SQLQueryBindings } from "bun:sqlite";
import type { SqlRunner } from "./sql-runner.ts";

export class BunDatabase implements Pick<SqlRunner, "run"> {
  constructor(private readonly handle: Pick<BunHandle, "run">) {}

  run(sql: string, params: unknown[] = []): void {
    this.handle.run(sql, params as SQLQueryBindings[]);
  }
}
