import type { ChangeMarker } from "./change-marker.ts";
import type { Database } from "./database.ts";
import type { Draft, NewDraft } from "./draft.ts";
import type { DraftReader } from "./draft-reader.ts";
import type { DraftWriter } from "./draft-writer.ts";
import type { ScopeFilter } from "./scope.ts";
import type { AddResult, RemoveResult, StoreFailure } from "./store-result.ts";

const INSERT_DRAFT =
  "INSERT INTO drafts (text, path, project_root, project_name, branch, repo, remote, session, profile) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)";
const NO_LIMIT = -1;
const READ_ONLY_CODE = "SQLITE_READONLY";
const CONSTRAINT_CODE = "SQLITE_CONSTRAINT";
const LOCKED_CODES = ["SQLITE_BUSY", "SQLITE_LOCKED"];
const SELECT_DRAFTS =
  "SELECT id, text, stashed_at, path, project_root, project_name, branch, repo, remote, session, profile FROM drafts";

type Row = Record<string, unknown>;

export class SqliteDraftStore implements DraftWriter, DraftReader, ChangeMarker {
  constructor(private readonly database: Database) {}

  changeMarker(): number {
    return this.database.dataVersion();
  }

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

  count(filter: ScopeFilter): number {
    const { clause, params } = scopeClause(filter);
    return this.database.all<{ total: number }>(`SELECT COUNT(*) AS total FROM drafts ${clause}`, params)[0].total;
  }

  list(filter: ScopeFilter, limit?: number): Draft[] {
    const { clause, params } = scopeClause(filter);
    const rows = this.database.all<Row>(`${SELECT_DRAFTS} ${clause} ORDER BY id DESC LIMIT ?`, [
      ...params,
      limit ?? NO_LIMIT,
    ]);
    return rows.flatMap((row) => draftOf(row) ?? []);
  }
}

function failureOf(error: unknown): StoreFailure {
  const code = String((error as { code?: unknown }).code);
  if (LOCKED_CODES.some((prefix) => code.startsWith(prefix))) return "locked";
  if (code.startsWith(READ_ONLY_CODE)) return "read-only";
  if (code.startsWith(CONSTRAINT_CODE)) return "rejected";
  return "unavailable";
}

function timeOf(value: unknown): Date | undefined {
  if (typeof value !== "string") return undefined;
  const time = new Date(value);
  return Number.isNaN(time.getTime()) ? undefined : time;
}

function optional(value: unknown): string | undefined {
  return typeof value === "string" && value !== "" ? value : undefined;
}

function draftOf(row: Row): Draft | undefined {
  if (typeof row.id !== "number" || typeof row.text !== "string") return undefined;
  const root = optional(row.project_root);
  const project = root
    ? {
        root,
        name: optional(row.project_name) ?? root.slice(root.lastIndexOf("/") + 1),
        branch: optional(row.branch),
        repo: optional(row.repo),
        remote: optional(row.remote),
      }
    : undefined;
  return {
    id: row.id,
    text: row.text,
    stashedAt: timeOf(row.stashed_at),
    origin: {
      path: optional(row.path),
      project,
      session: optional(row.session),
      profile: optional(row.profile),
    },
  };
}

function scopeClause(filter: ScopeFilter): { clause: string; params: string[] } {
  if (filter.kind === "path") return { clause: "WHERE path = ?", params: [filter.path] };
  if (filter.kind === "project")
    return { clause: "WHERE COALESCE(NULLIF(project_root, ''), path) = ?", params: [filter.key] };
  return { clause: "", params: [] };
}
