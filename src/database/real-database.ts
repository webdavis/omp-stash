import { Database as BunHandle } from "bun:sqlite";
import { closeSync, mkdirSync, openSync, statSync } from "node:fs";
import { BunDatabase } from "./bun-database.ts";
import { BunSleeper } from "./bun-sleeper.ts";
import { CheckpointingDatabase } from "./checkpointing-database.ts";
import type { Database } from "./database.ts";
import { DiskStashFile } from "../stash-file/disk-stash-file.ts";
import { NodeFileIdentity } from "../stash-file/node-file-identity.ts";
import { NodeFileSystem } from "../stash-file/node-file-system.ts";
import { ReopeningDatabase } from "./reopening-database.ts";
import type { SetupNotices } from "../settings/setup-notices.ts";
import { CHECKPOINT_EVERY_WRITES } from "./stash-constants.ts";
import { StashDatabaseOpener } from "./stash-database-opener.ts";
import type { StashPath } from "../stash-file/stash-path.ts";
import { UserVersionSchema } from "./user-version-schema.ts";

export function realDatabase(stashPath: StashPath, notices: Pick<SetupNotices, "databaseNewer">): Database {
  const file = new DiskStashFile(new NodeFileSystem(mkdirSync, (path, mode) => closeSync(openSync(path, "a", mode))));
  const opener = new StashDatabaseOpener(
    stashPath,
    file,
    new UserVersionSchema(),
    new BunSleeper(Bun.sleepSync),
    notices,
    (path) => new BunDatabase(new BunHandle(path)),
  );
  const identity = new NodeFileIdentity(stashPath, (path) => statSync(path, { throwIfNoEntry: false }));
  return new CheckpointingDatabase(new ReopeningDatabase(opener, identity), CHECKPOINT_EVERY_WRITES);
}
