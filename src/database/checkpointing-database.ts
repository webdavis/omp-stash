import type { Database } from "./database.ts";

const CHECKPOINT = "PRAGMA wal_checkpoint(PASSIVE)";

export class CheckpointingDatabase implements Database {
  private writes = 0;
  private depth = 0;

  constructor(
    private readonly database: Database,
    private readonly writesPerCheckpoint: number,
  ) {}

  run(sql: string, params?: unknown[]): void {
    this.database.run(sql, params);
    this.writes += 1;
    if (this.depth === 0) this.checkpointWhenDue();
  }

  all<Row>(sql: string, params?: unknown[]): Row[] {
    return this.database.all<Row>(sql, params);
  }

  inTransaction<Result>(work: () => Result): Result {
    const writesBefore = this.writes;
    this.depth += 1;
    let result: Result;
    try {
      result = this.database.inTransaction(work);
    } catch (error) {
      this.writes = writesBefore;
      throw error;
    } finally {
      this.depth -= 1;
    }
    if (this.depth === 0) this.checkpointWhenDue();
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
