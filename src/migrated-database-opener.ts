import type { Database } from "./database.ts";
import type { DatabaseOpener } from "./database-opener.ts";
import type { Schema } from "./schema.ts";
import type { SetupNotices } from "./setup-notices.ts";

const QUERY_ONLY = "PRAGMA query_only=1";

export class MigratedDatabaseOpener implements DatabaseOpener {
  constructor(
    private readonly opener: DatabaseOpener,
    private readonly schema: Schema,
    private readonly notices: Pick<SetupNotices, "databaseNewer">,
  ) {}

  open(): Database {
    const database = this.opener.open();
    try {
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
