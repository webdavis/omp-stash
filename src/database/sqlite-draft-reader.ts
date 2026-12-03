import { type Draft, projectAt } from "../stash/draft.ts";
import type { DraftReader } from "../stash/draft-reader.ts";
import type { ScopeFilter } from "../stash/scope.ts";
import type { SqlRunner } from "./sql-runner.ts";

const NO_LIMIT = -1;
const SELECT_DRAFTS =
  "SELECT id, CASE typeof(text) WHEN 'text' THEN CAST(text AS BLOB) END AS stored_bytes, stashed_at, path, project_root, project_name, branch, repo, remote, session, profile FROM drafts";
const REPLACEMENT_CHARACTER = "\uFFFD";
const UTF8 = new TextDecoder("utf-8", { ignoreBOM: true });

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
  if (typeof row.id !== "number" || !(row.stored_bytes instanceof Uint8Array)) return undefined;
  const text = UTF8.decode(row.stored_bytes);
  const root = optional(row.project_root);
  const project = root
    ? {
        ...projectAt(root, optional(row.project_name)),
        branch: optional(row.branch),
        repo: optional(row.repo),
        remote: optional(row.remote),
      }
    : undefined;
  return {
    id: row.id,
    text,
    storedBytes: text.includes(REPLACEMENT_CHARACTER) ? row.stored_bytes : undefined,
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
