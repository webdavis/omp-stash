import type { Database } from "./database.ts";

export class CheckpointingDatabase implements Database {
  constructor(
    private readonly database: Database,
    private readonly writesPerCheckpoint: number,
  ) {}

  run(sql: string, params?: unknown[]): void {
    this.database.run(sql, params);
  }

  all<Row>(sql: string, params?: unknown[]): Row[] {
    return this.database.all<Row>(sql, params);
  }

  inTransaction<Result>(work: () => Result): Result {
    return this.database.inTransaction(work);
  }

  dataVersion(): number {
    return this.database.dataVersion();
  }

  close(): void {
    this.database.close();
  }
}
