import type { ScopeFilters } from "./scope-filters.ts";
import type { Place, Scope, ScopeFilter } from "./scope.ts";

export class PlaceScopeFilters implements ScopeFilters {
  filterFor(scope: Scope, place: Place): ScopeFilter {
    return { kind: "all" };
  }
}
