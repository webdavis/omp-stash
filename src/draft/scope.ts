export const SCOPES = ["path", "project", "all"] as const;
export type Scope = (typeof SCOPES)[number];
export type Place = { path: string; projectKey: string; repo?: string };
export type ScopeFilter =
  { kind: "all" } | { kind: "path"; path: string } | { kind: "project"; key: string; repo?: string };

export function filterFor(scope: Scope, place: Place): ScopeFilter {
  if (scope === "path") return { kind: "path", path: place.path };
  if (scope === "project")
    return { kind: "project", key: place.projectKey, ...(place.repo !== undefined && { repo: place.repo }) };
  return { kind: "all" };
}

export function nextScope(scope: Scope): Scope {
  return SCOPES[(SCOPES.indexOf(scope) + 1) % SCOPES.length];
}
