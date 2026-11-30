import type { Database } from "./database.ts";
import type { DatabaseOpener } from "./database-opener.ts";

export class ReopeningDatabase implements Database {
  private database: Database | undefined;

  constructor(private readonly opener: DatabaseOpener) {}

  run(sql: string, params?: unknown[]): void {
    this.current().run(sql, params);
  }

  all<Row>(sql: string, params?: unknown[]): Row[] {
    return this.current().all<Row>(sql, params);
  }

  inTransaction<Result>(work: () => Result): Result {
    return this.current().inTransaction(work);
  }

  dataVersion(): number {
    return this.current().dataVersion();
  }

  close(): void {
    this.current().close();
  }

  private current(): Database {
    this.database ??= this.opener.open();
    return this.database;
  }
}
