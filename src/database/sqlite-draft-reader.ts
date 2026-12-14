import { type Draft, projectAt } from "../draft/draft.ts";
import type { DraftReader } from "../draft/draft-reader.ts";
import type { ScopeFilter } from "../draft/scope.ts";
import type { SqlRunner } from "./sql-runner.ts";

const NO_LIMIT = -1;
const SELECT_DRAFTS =
  "SELECT id, text, CAST(text AS BLOB) AS stored_bytes, stashed_at, path, project_root, project_name, branch, repo, remote, session, profile FROM drafts";
const REPLACEMENT_CHARACTER = "\uFFFD";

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
        ...projectAt(root, optional(row.project_name)),
        branch: optional(row.branch),
        repo: optional(row.repo),
        remote: optional(row.remote),
      }
    : undefined;
  return {
    id: row.id,
    text: row.text,
    storedBytes: row.text.includes(REPLACEMENT_CHARACTER) ? (row.stored_bytes as Uint8Array) : undefined,
    stashedAt: timeOf(row.stashed_at),
    origin: {
      path: optional(row.path),
      project,
      session: optional(row.session),
      profile: optional(row.profile),
    },
  };
}

const PROJECT_CLAUSE = "WHERE COALESCE(NULLIF(project_root, ''), path) = ?";
const REPO_CLAUSE = "WHERE repo = ? OR (COALESCE(repo, '') = '' AND COALESCE(NULLIF(project_root, ''), path) = ?)";

function scopeClause(filter: ScopeFilter): { clause: string; params: string[] } {
  if (filter.kind === "path") return { clause: "WHERE path = ?", params: [filter.path] };
  if (filter.kind === "project" && filter.repo !== undefined)
    return { clause: REPO_CLAUSE, params: [filter.repo, filter.key] };
  if (filter.kind === "project") return { clause: PROJECT_CLAUSE, params: [filter.key] };
  return { clause: "", params: [] };
}
