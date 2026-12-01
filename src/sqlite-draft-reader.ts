import type { Draft } from "./draft.ts";
import type { DraftReader } from "./draft-reader.ts";
import { folderNameOf } from "./folder-name.ts";
import type { ScopeFilter } from "./scope.ts";
import type { SqlRunner } from "./sql-runner.ts";

const NO_LIMIT = -1;
const SELECT_DRAFTS =
  "SELECT id, text, stashed_at, path, project_root, project_name, branch, repo, remote, session, profile FROM drafts";

type Row = Record<string, unknown>;

export class SqliteDraftReader implements DraftReader {
  constructor(private readonly database: Pick<SqlRunner, "all">) {}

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
        name: optional(row.project_name) ?? folderNameOf(root),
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
