export type Scope = "path" | "project" | "all";
export type Place = { path: string; projectKey: string };
export type ScopeFilter = { kind: "all" } | { kind: "path"; path: string } | { kind: "project"; key: string };
