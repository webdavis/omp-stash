import type { Database } from "./database.ts";
import type { DatabaseOpener } from "./database-opener.ts";
import type { Sleeper } from "./sleeper.ts";

export class RetryingDatabaseOpener implements DatabaseOpener {
  constructor(
    private readonly opener: DatabaseOpener,
    private readonly sleeper: Sleeper,
  ) {}

  open(): Database {
    return this.opener.open();
  }
}
