import type { Database } from "./database.ts";
import type { DatabaseOpener } from "./database-opener.ts";

const READ_JOURNAL_MODE = "PRAGMA journal_mode";
const SET_WAL = "PRAGMA journal_mode=WAL";
const WAL = "wal";
const SET_SYNCHRONOUS = "PRAGMA synchronous=NORMAL";
export class ConfiguredDatabaseOpener implements DatabaseOpener {
  constructor(private readonly opener: DatabaseOpener) {}

  open(): Database {
    const database = this.opener.open();
    const [{ journal_mode: mode }] = database.all<{ journal_mode: string }>(READ_JOURNAL_MODE) as [
      { journal_mode: string },
    ];
    if (mode !== WAL) {
      const [{ journal_mode: switched }] = database.all<{ journal_mode: string }>(SET_WAL) as [
        { journal_mode: string },
      ];
      if (switched !== WAL) throw new Error(`the database stayed in ${switched} mode`);
    }
    database.run(SET_SYNCHRONOUS);
    return database;
  }
}
