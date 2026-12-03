import type { ChangeMarker } from "../indicator/change-marker.ts";
import type { Database } from "./database.ts";

export class SqliteChangeMarker implements ChangeMarker {
  constructor(private readonly database: Pick<Database, "dataVersion">) {}

  changeMarker(): number {
    return this.database.dataVersion();
  }
}
