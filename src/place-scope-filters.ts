import type { ScopeFilters } from "./scope-filters.ts";
import type { Place, Scope, ScopeFilter } from "./scope.ts";

export class PlaceScopeFilters implements ScopeFilters {
  filterFor(scope: Scope, place: Place): ScopeFilter {
    if (scope === "path") return { kind: "path", path: place.path };
    if (scope === "project") return { kind: "project", key: place.projectKey };
    return { kind: "all" };
  }
}
