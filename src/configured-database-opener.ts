import type { Database } from "./database.ts";
import type { DatabaseOpener } from "./database-opener.ts";

const READ_JOURNAL_MODE = "PRAGMA journal_mode";
const SET_WAL = "PRAGMA journal_mode=WAL";
const WAL = "wal";
export class ConfiguredDatabaseOpener implements DatabaseOpener {
  constructor(private readonly opener: DatabaseOpener) {}

  open(): Database {
    const database = this.opener.open();
    const [{ journal_mode: mode }] = database.all<{ journal_mode: string }>(READ_JOURNAL_MODE) as [
      { journal_mode: string },
    ];
    if (mode !== WAL) database.all(SET_WAL);
    return database;
  }
}
