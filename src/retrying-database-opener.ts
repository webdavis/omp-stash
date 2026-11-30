import type { Database } from "./database.ts";
import type { DatabaseOpener } from "./database-opener.ts";
import type { Sleeper } from "./sleeper.ts";

const RETRY_DELAYS_MILLISECONDS = [100, 200, 400];

export class RetryingDatabaseOpener implements DatabaseOpener {
  constructor(
    private readonly opener: DatabaseOpener,
    private readonly sleeper: Sleeper,
  ) {}

  open(): Database {
    for (const delay of RETRY_DELAYS_MILLISECONDS) {
      try {
        return this.opener.open();
      } catch {
        this.sleeper.sleep(delay);
      }
    }
    return this.opener.open();
  }
}
