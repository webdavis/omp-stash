import type { Database } from "./database.ts";

const CHECKPOINT = "PRAGMA wal_checkpoint(PASSIVE)";

export class CheckpointingDatabase implements Database {
  private writes = 0;
  private inTransactionNow = false;

  constructor(
    private readonly database: Database,
    private readonly writesPerCheckpoint: number,
  ) {}

  run(sql: string, params?: unknown[]): void {
    this.database.run(sql, params);
    this.writes += 1;
    if (!this.inTransactionNow) this.checkpointWhenDue();
  }

  all<Row>(sql: string, params?: unknown[]): Row[] {
    return this.database.all<Row>(sql, params);
  }

  inTransaction<Result>(work: () => Result): Result {
    this.inTransactionNow = true;
    let result: Result;
    try {
      result = this.database.inTransaction(work);
    } finally {
      this.inTransactionNow = false;
    }
    this.checkpointWhenDue();
    return result;
  }

  dataVersion(): number {
    return this.database.dataVersion();
  }

  close(): void {
    this.database.close();
  }

  private checkpointWhenDue(): void {
    if (this.writes < this.writesPerCheckpoint) return;
    try {
      this.database.run(CHECKPOINT);
      this.writes = 0;
    } catch {}
  }
}
