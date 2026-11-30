import type { Database } from "./database.ts";
import type { DatabaseOpener } from "./database-opener.ts";

export class ReopeningDatabase implements Pick<Database, "run"> {
  private database: Database | undefined;

  constructor(private readonly opener: DatabaseOpener) {}

  run(sql: string, params?: unknown[]): void {
    this.current().run(sql, params);
  }

  private current(): Database {
    this.database ??= this.opener.open();
    return this.database;
  }
}
