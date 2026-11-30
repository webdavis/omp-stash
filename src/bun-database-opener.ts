import { Database as BunHandle } from "bun:sqlite";
import { BunDatabase } from "./bun-database.ts";
import type { Database } from "./database.ts";
import type { DatabaseOpener } from "./database-opener.ts";
import type { StashFile } from "./stash-file.ts";
import type { StashPath } from "./stash-path.ts";

export class BunDatabaseOpener implements DatabaseOpener {
  constructor(
    private readonly path: StashPath,
    private readonly file: StashFile,
  ) {}

  open(): Database {
    const path = this.path.get();
    this.file.prepare(path);
    return new BunDatabase(new BunHandle(path));
  }
}
