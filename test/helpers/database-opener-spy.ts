import type { Database } from "../../src/database/database.ts";
import type { DatabaseOpener } from "../../src/database/database-opener.ts";

export class DatabaseOpenerSpy implements DatabaseOpener {
  opened = 0;
  private readonly outcomes: (Database | Error)[];

  constructor(...outcomes: (Database | Error)[]) {
    this.outcomes = outcomes;
  }

  open(): Database {
    const outcome = this.outcomes[Math.min(this.opened, this.outcomes.length - 1)];
    this.opened += 1;
    if (outcome instanceof Error) throw outcome;
    return outcome;
  }
}
