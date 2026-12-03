import type { Database } from "./database.ts";
import type { DatabaseOpener } from "./database-opener.ts";
import type { FileIdentity } from "../stash-file/file-identity.ts";
import { SQLITE_IOERR_VNODE, hasSqliteCode } from "./sqlite-error.ts";

export class ReopeningDatabase implements Database {
  private database: Database | undefined;
  private openedAs: string | undefined;
  private transaction: Database | undefined;

  constructor(
    private readonly opener: DatabaseOpener,
    private readonly file: FileIdentity,
  ) {}

  run(sql: string, params?: unknown[]): void {
    this.use((database) => database.run(sql, params));
  }

  all<Row>(sql: string, params?: unknown[]): Row[] {
    return this.use((database) => database.all<Row>(sql, params));
  }

  inTransaction<Result>(work: () => Result): Result {
    return this.use((database) => {
      const outer = this.transaction;
      this.transaction = database;
      try {
        return database.inTransaction(work);
      } finally {
        this.transaction = outer;
      }
    });
  }

  dataVersion(): number {
    return this.use((database) => database.dataVersion());
  }

  close(): void {
    this.use((database) => database.close());
  }

  private use<Result>(call: (database: Database) => Result): Result {
    if (this.transaction) return call(this.transaction);
    try {
      return call(this.current());
    } catch (error) {
      if (!hasSqliteCode(error, SQLITE_IOERR_VNODE)) throw error;
      this.discard();
      return call(this.current());
    }
  }

  private current(): Database {
    if (this.database && this.file.current() !== this.openedAs) this.discard();
    if (!this.database) {
      this.database = this.opener.open();
      this.openedAs = this.file.current();
    }
    return this.database;
  }

  private discard(): void {
    this.database?.close();
    this.database = undefined;
  }
}
