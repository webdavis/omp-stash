import type { Draft, NewDraft } from "../draft/draft.ts";
import type { DraftWriter } from "../draft/draft-writer.ts";
import type { SqlRunner } from "./sql-runner.ts";
import { SQLITE_BUSY, SQLITE_CONSTRAINT, SQLITE_LOCKED, SQLITE_READONLY, hasSqliteCode } from "./sqlite-error.ts";
import type { AddResult, RemoveResult, StoreFailure, UpdateResult } from "../draft/store-result.ts";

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
    try {
      const removed = this.database.inTransaction(() => drafts.filter((draft) => this.removeUnchanged(draft)).length);
      return { removed };
    } catch (error) {
      return { failed: failureOf(error) };
    }
  }

  private removeUnchanged(draft: Draft): boolean {
    const deleted = draft.storedBytes
      ? this.database.all(
          "DELETE FROM drafts WHERE id = ? AND typeof(text) = 'text' AND CAST(text AS BLOB) = ? RETURNING id",
          [draft.id, draft.storedBytes],
        )
      : this.database.all("DELETE FROM drafts WHERE id = ? AND text = ? RETURNING id", [draft.id, draft.text]);
    return deleted.length > 0;
  }

  update(draft: Draft, text: string): UpdateResult {
    try {
      const { clause, params } = unchangedRowOf(draft);
      return {
        updated: this.database.all(`UPDATE drafts SET text = ? WHERE ${clause} RETURNING id`, [text, ...params]).length,
      };
    } catch (error) {
      return { failed: failureOf(error) };
    }
  }
}

function unchangedRowOf(draft: Draft): { clause: string; params: unknown[] } {
  return draft.storedBytes
    ? { clause: "id = ? AND typeof(text) = 'text' AND CAST(text AS BLOB) = ?", params: [draft.id, draft.storedBytes] }
    : { clause: "id = ? AND text = ?", params: [draft.id, draft.text] };
}

function failureOf(error: unknown): StoreFailure {
  if (hasSqliteCode(error, SQLITE_BUSY, SQLITE_LOCKED)) return "locked";
  if (hasSqliteCode(error, SQLITE_READONLY)) return "read-only";
  if (hasSqliteCode(error, SQLITE_CONSTRAINT)) return "rejected";
  return "unavailable";
}
