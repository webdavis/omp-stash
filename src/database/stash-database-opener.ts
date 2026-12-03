import type { Database } from "./database.ts";
import type { DatabaseOpener } from "./database-opener.ts";
import type { Schema } from "./schema.ts";
import type { SetupNotices } from "../settings/setup-notices.ts";
import type { Sleeper } from "./sleeper.ts";
import { SQLITE_BUSY, hasSqliteCode } from "./sqlite-error.ts";
import type { StashFile } from "../stash-file/stash-file.ts";
import type { StashPath } from "../stash-file/stash-path.ts";

const RETRY_DELAYS_MILLISECONDS = [100, 200, 400];
const READ_JOURNAL_MODE = "PRAGMA journal_mode";
const SET_WAL = "PRAGMA journal_mode=WAL";
const WAL = "wal";
const SET_SYNCHRONOUS = "PRAGMA synchronous=NORMAL";
const BUSY_TIMEOUT_MILLISECONDS = 5000;
const SET_BUSY_TIMEOUT = `PRAGMA busy_timeout=${BUSY_TIMEOUT_MILLISECONDS}`;
const SET_SECURE_DELETE = "PRAGMA secure_delete=ON";
const QUERY_ONLY = "PRAGMA query_only=1";

export class StashDatabaseOpener implements DatabaseOpener {
  constructor(
    private readonly path: StashPath,
    private readonly file: StashFile,
    private readonly schema: Schema,
    private readonly sleeper: Sleeper,
    private readonly notices: Pick<SetupNotices, "databaseNewer">,
    private readonly connect: (path: string) => Database,
  ) {}

  open(): Database {
    for (const delay of RETRY_DELAYS_MILLISECONDS) {
      try {
        return this.openOnce();
      } catch (error) {
        if (!hasSqliteCode(error, SQLITE_BUSY)) throw error;
        this.sleeper.sleep(delay);
      }
    }
    return this.openOnce();
  }

  private openOnce(): Database {
    const path = this.path.get();
    this.file.prepare(path);
    const database = this.connect(path);
    try {
      configure(database);
      if (this.schema.ensure(database) === "newer") {
        database.run(QUERY_ONLY);
        this.notices.databaseNewer();
      }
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
