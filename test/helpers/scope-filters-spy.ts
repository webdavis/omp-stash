import type { Place, Scope, ScopeFilter } from "../../src/scope.ts";
import type { ScopeFilters } from "../../src/scope-filters.ts";

export class ScopeFiltersSpy implements ScopeFilters {
  readonly messages: string[] = [];

  filterFor(scope: Scope, place: Place): ScopeFilter {
    this.messages.push(`filterFor ${scope} ${place.path}`);
    return { kind: "project", key: `${scope} ${place.path}` };
  }
}
