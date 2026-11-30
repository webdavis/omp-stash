import type { SqlRunner } from "./sql-runner.ts";

export interface Schema {
  ensure(sql: SqlRunner): "current" | "newer";
}
