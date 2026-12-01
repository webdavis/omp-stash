import type { Database } from "../../../src/database.ts";
import { realDatabase } from "../../../src/real-database.ts";
import { SqliteChangeMarker } from "../../../src/sqlite-change-marker.ts";
import { SqliteDraftReader } from "../../../src/sqlite-draft-reader.ts";
import { SqliteDraftWriter } from "../../../src/sqlite-draft-writer.ts";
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
