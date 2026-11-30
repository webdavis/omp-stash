import type { Database } from "./database.ts";
import type { DatabaseOpener } from "./database-opener.ts";

const VNODE_CODE = "SQLITE_IOERR_VNODE";

export class ReopeningDatabase implements Database {
  private database: Database | undefined;

  constructor(private readonly opener: DatabaseOpener) {}

  run(sql: string, params?: unknown[]): void {
    this.use((database) => database.run(sql, params));
  }

  all<Row>(sql: string, params?: unknown[]): Row[] {
    return this.use((database) => database.all<Row>(sql, params));
  }

  inTransaction<Result>(work: () => Result): Result {
    return this.use((database) => database.inTransaction(work));
  }

  dataVersion(): number {
    return this.use((database) => database.dataVersion());
  }

  close(): void {
    this.use((database) => database.close());
  }

  private use<Result>(call: (database: Database) => Result): Result {
    try {
      return call(this.current());
    } catch (error) {
      if (String((error as { code?: unknown }).code) !== VNODE_CODE) throw error;
      this.database?.close();
      this.database = undefined;
      return call(this.current());
    }
  }

  private current(): Database {
    this.database ??= this.opener.open();
    return this.database;
  }
}
