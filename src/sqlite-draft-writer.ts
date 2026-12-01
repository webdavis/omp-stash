import type { Database } from "./database.ts";
import type { NewDraft } from "./draft.ts";
import type { DraftWriter } from "./draft-writer.ts";
import type { AddResult, RemoveResult, StoreFailure } from "./store-result.ts";

const INSERT_DRAFT =
  "INSERT INTO drafts (text, path, project_root, project_name, branch, repo, remote, session, profile) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)";
const READ_ONLY_CODE = "SQLITE_READONLY";
const CONSTRAINT_CODE = "SQLITE_CONSTRAINT";
const LOCKED_CODES = ["SQLITE_BUSY", "SQLITE_LOCKED"];

export class SqliteDraftWriter implements DraftWriter {
  constructor(private readonly database: Database) {}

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

  remove(ids: number[]): RemoveResult {
    const placeholders = ids.map(() => "?").join(", ");
    try {
      const removed = this.database.inTransaction(() => {
        this.database.run(`DELETE FROM drafts WHERE id IN (${placeholders})`, ids);
        return this.database.all<{ total: number }>("SELECT changes() AS total")[0].total;
      });
      return { removed };
    } catch (error) {
      return { failed: failureOf(error) };
    }
  }
}

function failureOf(error: unknown): StoreFailure {
  const code = String((error as { code?: unknown }).code);
  if (LOCKED_CODES.some((prefix) => code.startsWith(prefix))) return "locked";
  if (code.startsWith(READ_ONLY_CODE)) return "read-only";
  if (code.startsWith(CONSTRAINT_CODE)) return "rejected";
  return "unavailable";
}
