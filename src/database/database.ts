import type { SqlRunner } from "./sql-runner.ts";

export interface Database extends SqlRunner {
  dataVersion(): number;
  close(): void;
}
