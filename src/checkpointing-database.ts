import type { Database } from "./database.ts";

const CHECKPOINT = "PRAGMA wal_checkpoint(PASSIVE)";

export class CheckpointingDatabase implements Database {
  private writes = 0;

  constructor(
    private readonly database: Database,
    private readonly writesPerCheckpoint: number,
  ) {}

  run(sql: string, params?: unknown[]): void {
    this.database.run(sql, params);
    this.writes += 1;
    if (this.writes >= this.writesPerCheckpoint) {
      this.database.run(CHECKPOINT);
      this.writes = 0;
    }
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
