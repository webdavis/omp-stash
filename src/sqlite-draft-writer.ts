import type { Draft, NewDraft } from "./draft.ts";
import type { DraftWriter } from "./draft-writer.ts";
import type { SqlRunner } from "./sql-runner.ts";
import { SQLITE_BUSY, SQLITE_CONSTRAINT, SQLITE_LOCKED, SQLITE_READONLY, hasSqliteCode } from "./sqlite-error.ts";
import type { AddResult, RemoveResult, StoreFailure } from "./store-result.ts";

const INSERT_DRAFT =
  "INSERT INTO drafts (text, path, project_root, project_name, branch, repo, remote, session, profile) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)";

export class SqliteDraftWriter implements DraftWriter {
  constructor(private readonly database: SqlRunner) {}

  add(draft: NewDraft): AddResult {
    try {
      return { stashed: this.insert(draft) };
    } catch (error) {
      return { failed: failureOf(error) };
    }
  }

  private insert(draft: NewDraft): number {
    const { origin } = draft;
    const project = origin.project;
    return this.database.inTransaction(() => {
      this.database.run(INSERT_DRAFT, [
        draft.text,
        origin.path ?? null,
        project?.root ?? null,
        project?.name ?? null,
        project?.branch ?? null,
        project?.repo ?? null,
        project?.remote ?? null,
        origin.session ?? null,
        origin.profile ?? null,
      ]);
      return this.database.all<{ id: number }>("SELECT last_insert_rowid() AS id")[0].id;
    });
  }

  remove(drafts: readonly Draft[]): RemoveResult {
    const rows = drafts.map(() => "(?, ?)").join(", ");
    const params = drafts.flatMap((draft) => [draft.id, draft.text]);
    try {
      const removed = this.database.inTransaction(() => {
        this.database.run(`DELETE FROM drafts WHERE (id, text) IN (VALUES ${rows})`, params);
        return this.database.all<{ total: number }>("SELECT changes() AS total")[0].total;
      });
      return { removed };
    } catch (error) {
      return { failed: failureOf(error) };
    }
  }
}

function failureOf(error: unknown): StoreFailure {
  if (hasSqliteCode(error, SQLITE_BUSY, SQLITE_LOCKED)) return "locked";
  if (hasSqliteCode(error, SQLITE_READONLY)) return "read-only";
  if (hasSqliteCode(error, SQLITE_CONSTRAINT)) return "rejected";
  return "unavailable";
}
