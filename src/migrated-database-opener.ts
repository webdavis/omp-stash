import type { Database } from "./database.ts";
import type { DatabaseOpener } from "./database-opener.ts";
import type { Schema } from "./schema.ts";
import type { SetupNotices } from "./setup-notices.ts";

export class MigratedDatabaseOpener implements DatabaseOpener {
  constructor(
    private readonly opener: DatabaseOpener,
    private readonly schema: Schema,
    private readonly notices: Pick<SetupNotices, "databaseNewer">,
  ) {}

  open(): Database {
    const database = this.opener.open();
    this.schema.ensure(database);
    return database;
  }
}
