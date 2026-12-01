import { statSync } from "node:fs";
import { BunDatabaseOpener } from "../../../src/bun-database-opener.ts";
import { CheckpointingDatabase } from "../../../src/checkpointing-database.ts";
import { ConfiguredDatabaseOpener } from "../../../src/configured-database-opener.ts";
import type { Database } from "../../../src/database.ts";
import { DiskStashFile } from "../../../src/disk-stash-file.ts";
import { MigratedDatabaseOpener } from "../../../src/migrated-database-opener.ts";
import { NodeFileIdentity } from "../../../src/node-file-identity.ts";
import { ReopeningDatabase } from "../../../src/reopening-database.ts";
import { RetryingDatabaseOpener } from "../../../src/retrying-database-opener.ts";
import { SqliteChangeMarker } from "../../../src/sqlite-change-marker.ts";
import { SqliteDraftReader } from "../../../src/sqlite-draft-reader.ts";
import { SqliteDraftWriter } from "../../../src/sqlite-draft-writer.ts";
import { UserVersionSchema } from "../../../src/user-version-schema.ts";
import { RealFileSystem } from "./real-file-system.ts";
import { RealSleeper } from "./real-sleeper.ts";
import { SilentSetupNotices } from "./silent-setup-notices.ts";

const WRITES_PER_CHECKPOINT = 50;

function bareOpener(databasePath: string) {
  const path = { get: () => databasePath };
  return new ConfiguredDatabaseOpener(new BunDatabaseOpener(path, new DiskStashFile(new RealFileSystem())));
}

function fileIdentity(databasePath: string) {
  return new NodeFileIdentity({ get: () => databasePath }, (path) => statSync(path, { throwIfNoEntry: false }));
}

export function openWithoutSchema(databasePath: string): Database {
  return new RetryingDatabaseOpener(bareOpener(databasePath), new RealSleeper()).open();
}

export type Stack = {
  writer: SqliteDraftWriter;
  reader: SqliteDraftReader;
  marker: SqliteChangeMarker;
  database: Database;
};

export function openStack(databasePath: string): Stack {
  const migrated = new MigratedDatabaseOpener(
    bareOpener(databasePath),
    new UserVersionSchema(),
    new SilentSetupNotices(),
  );
  const database = new CheckpointingDatabase(
    new ReopeningDatabase(new RetryingDatabaseOpener(migrated, new RealSleeper()), fileIdentity(databasePath)),
    WRITES_PER_CHECKPOINT,
  );
  return {
    writer: new SqliteDraftWriter(database),
    reader: new SqliteDraftReader(database),
    marker: new SqliteChangeMarker(database),
    database,
  };
}
