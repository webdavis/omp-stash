import { closeSync, mkdirSync, openSync, statSync } from "node:fs";
import { BunDatabaseOpener } from "./bun-database-opener.ts";
import { BunSleeper } from "./bun-sleeper.ts";
import { CheckpointingDatabase } from "./checkpointing-database.ts";
import { ConfiguredDatabaseOpener } from "./configured-database-opener.ts";
import type { Database } from "./database.ts";
import { DiskStashFile } from "./disk-stash-file.ts";
import { MigratedDatabaseOpener } from "./migrated-database-opener.ts";
import { NodeFileIdentity } from "./node-file-identity.ts";
import { NodeFileSystem } from "./node-file-system.ts";
import { ReopeningDatabase } from "./reopening-database.ts";
import { RetryingDatabaseOpener } from "./retrying-database-opener.ts";
import type { SetupNotices } from "./setup-notices.ts";
import { CHECKPOINT_EVERY_WRITES } from "./stash-constants.ts";
import type { StashPath } from "./stash-path.ts";
import { UserVersionSchema } from "./user-version-schema.ts";

export function realDatabase(stashPath: StashPath, notices: Pick<SetupNotices, "databaseNewer">): Database {
  const file = new DiskStashFile(new NodeFileSystem(mkdirSync, (path, mode) => closeSync(openSync(path, "a", mode))));
  const opener = new RetryingDatabaseOpener(
    new MigratedDatabaseOpener(
      new ConfiguredDatabaseOpener(new BunDatabaseOpener(stashPath, file)),
      new UserVersionSchema(),
      notices,
    ),
    new BunSleeper(Bun.sleepSync),
  );
  const identity = new NodeFileIdentity(stashPath, (path) => statSync(path, { throwIfNoEntry: false }));
  return new CheckpointingDatabase(new ReopeningDatabase(opener, identity), CHECKPOINT_EVERY_WRITES);
}
