import type { Database } from "./database.ts";
import type { Draft, NewDraft } from "./draft.ts";
import type { DraftReader } from "./draft-reader.ts";
import type { DraftWriter } from "./draft-writer.ts";
import type { ScopeFilter } from "./scope.ts";
import type { AddResult, RemoveResult } from "./store-result.ts";

const INSERT_DRAFT =
  "INSERT INTO drafts (text, path, project_root, project_name, branch, repo, remote, session, profile) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)";
const NO_LIMIT = -1;
const SELECT_DRAFTS =
  "SELECT id, text, stashed_at, path, project_root, project_name, branch, repo, remote, session, profile FROM drafts";

type Row = {
  id: number;
  text: string;
  stashed_at: string;
  path: string;
  project_root: string;
  project_name: string;
  branch: string;
  repo: string;
  remote: string;
  session: string;
  profile: string;
};

export class SqliteDraftStore implements DraftWriter, Pick<DraftReader, "list" | "count"> {
  constructor(private readonly database: Database) {}

  add(draft: NewDraft): AddResult {
    const { origin } = draft;
    const project = origin.project;
    const stashed = this.database.inTransaction(() => {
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
    return { stashed };
  }

  remove(ids: number[]): RemoveResult {
    const placeholders = ids.map(() => "?").join(", ");
    const removed = this.database.inTransaction(() => {
      this.database.run(`DELETE FROM drafts WHERE id IN (${placeholders})`, ids);
      return this.database.all<{ total: number }>("SELECT changes() AS total")[0].total;
    });
    return { removed };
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
    return rows.map(draftOf);
  }
}

function draftOf(row: Row): Draft {
  const project = row.project_root
    ? { root: row.project_root, name: row.project_name, branch: row.branch, repo: row.repo, remote: row.remote }
    : undefined;
  return {
    id: row.id,
    text: row.text,
    stashedAt: new Date(row.stashed_at),
    origin: { path: row.path, project, session: row.session, profile: row.profile },
  };
}

function scopeClause(filter: ScopeFilter): { clause: string; params: string[] } {
  if (filter.kind === "path") return { clause: "WHERE path = ?", params: [filter.path] };
  if (filter.kind === "project")
    return { clause: "WHERE COALESCE(NULLIF(project_root, ''), path) = ?", params: [filter.key] };
  return { clause: "", params: [] };
}
