import type { ChangeMarker } from "./change-marker.ts";
import type { Database } from "./database.ts";

export class SqliteChangeMarker implements ChangeMarker {
  constructor(private readonly database: Database) {}

  changeMarker(): number {
    return this.database.dataVersion();
  }
}
