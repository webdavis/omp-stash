import type { Place, Scope, ScopeFilter } from "../../src/scope.ts";
import type { ScopeFilters } from "../../src/scope-filters.ts";

export class ScopeFiltersSpy implements ScopeFilters {
  readonly messages: string[] = [];

  constructor(private readonly filters: Record<Scope, ScopeFilter>) {}

  filterFor(scope: Scope, place: Place): ScopeFilter {
    this.messages.push(`filterFor ${scope} ${place.path}`);
    return this.filters[scope];
  }
}
