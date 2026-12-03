import type { Database } from "../../../src/database/database.ts";
import { realDatabase } from "../../../src/database/real-database.ts";
import { SqliteChangeMarker } from "../../../src/database/sqlite-change-marker.ts";
import { SqliteDraftReader } from "../../../src/database/sqlite-draft-reader.ts";
import { SqliteDraftWriter } from "../../../src/database/sqlite-draft-writer.ts";
import { SetupNoticesSpy } from "../../helpers/setup-notices-spy.ts";
import { StashPathStub } from "../../helpers/stash-path-stub.ts";

export type Stack = {
  writer: SqliteDraftWriter;
  reader: SqliteDraftReader;
  marker: SqliteChangeMarker;
  database: Database;
};

export function openStack(databasePath: string): Stack {
  const database = realDatabase(new StashPathStub(databasePath), new SetupNoticesSpy());
  return {
    writer: new SqliteDraftWriter(database),
    reader: new SqliteDraftReader(database),
    marker: new SqliteChangeMarker(database),
    database,
  };
}
