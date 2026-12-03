import type { Schema } from "./schema.ts";
import type { SqlRunner } from "./sql-runner.ts";

const SCHEMA_VERSION = 1;
const CREATE_DRAFTS_TABLE = `CREATE TABLE IF NOT EXISTS drafts (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  text         TEXT NOT NULL
               CHECK (typeof(text) = 'text' AND trim(text, ' ' || char(9, 10, 13)) <> ''
                      AND length(text) <= 1000000 AND instr(text, char(0)) = 0),
  stashed_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
               CHECK (stashed_at GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]*'
                      AND datetime(stashed_at) IS NOT NULL),
  path TEXT, project_root TEXT, project_name TEXT, branch TEXT,
  repo TEXT, remote TEXT, session TEXT, profile TEXT
)`;
const CREATE_PATH_INDEX = "CREATE INDEX IF NOT EXISTS drafts_path ON drafts (path)";
const READ_VERSION = "PRAGMA user_version";

export class UserVersionSchema implements Schema {
  ensure(sql: SqlRunner): "current" | "newer" {
    return sql.inTransaction(() => {
      const [{ user_version: version }] = sql.all<{ user_version: number }>(READ_VERSION) as [{ user_version: number }];
      if (version > SCHEMA_VERSION) return "newer";
      if (version === SCHEMA_VERSION) return "current";
      sql.run(CREATE_DRAFTS_TABLE);
      sql.run(CREATE_PATH_INDEX);
      sql.run(`PRAGMA user_version = ${SCHEMA_VERSION}`);
      return "current";
    });
  }
}
