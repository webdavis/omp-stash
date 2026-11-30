import type { Place, Scope, ScopeFilter } from "./scope.ts";

export interface ScopeFilters {
  filterFor(scope: Scope, place: Place): ScopeFilter;
}
