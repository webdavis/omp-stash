import type { Database } from "./database.ts";
import type { DatabaseOpener } from "./database-opener.ts";

const READ_JOURNAL_MODE = "PRAGMA journal_mode";
const SET_WAL = "PRAGMA journal_mode=WAL";
const WAL = "wal";
const SET_SYNCHRONOUS = "PRAGMA synchronous=NORMAL";
const BUSY_TIMEOUT_MILLISECONDS = 5000;
const SET_BUSY_TIMEOUT = `PRAGMA busy_timeout=${BUSY_TIMEOUT_MILLISECONDS}`;
const SET_SECURE_DELETE = "PRAGMA secure_delete=ON";

export class ConfiguredDatabaseOpener implements DatabaseOpener {
  constructor(private readonly opener: DatabaseOpener) {}

  open(): Database {
    const database = this.opener.open();
    try {
      configure(database);
    } catch (error) {
      database.close();
      throw error;
    }
    return database;
  }
}

function configure(database: Database): void {
  database.run(SET_BUSY_TIMEOUT);
  const [{ journal_mode: mode }] = database.all<{ journal_mode: string }>(READ_JOURNAL_MODE) as [
    { journal_mode: string },
  ];
  if (mode !== WAL) {
    const [{ journal_mode: switched }] = database.all<{ journal_mode: string }>(SET_WAL) as [{ journal_mode: string }];
    if (switched !== WAL) throw new Error(`the database stayed in ${switched} mode`);
  }
  database.run(SET_SYNCHRONOUS);
  database.run(SET_SECURE_DELETE);
}
