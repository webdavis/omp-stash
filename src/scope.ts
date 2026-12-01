export const SCOPES = ["path", "project", "all"] as const;
export type Scope = (typeof SCOPES)[number];
export type Place = { path: string; projectKey: string };
export type ScopeFilter = { kind: "all" } | { kind: "path"; path: string } | { kind: "project"; key: string };
