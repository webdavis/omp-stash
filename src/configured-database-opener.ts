import type { Database } from "./database.ts";
import type { DatabaseOpener } from "./database-opener.ts";

export class ConfiguredDatabaseOpener implements DatabaseOpener {
  constructor(private readonly opener: DatabaseOpener) {}

  open(): Database {
    const database = this.opener.open();
    database.all("PRAGMA journal_mode=WAL");
    return database;
  }
}
