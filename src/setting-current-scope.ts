import type { CurrentPlace } from "./current-place.ts";
import type { CurrentScope } from "./current-scope.ts";
import type { ScopeFilters } from "./scope-filters.ts";
import type { ScopeFilter } from "./scope.ts";
import type { Settings } from "./settings.ts";

export class SettingCurrentScope implements CurrentScope {
  constructor(
    private readonly settings: Settings,
    private readonly places: CurrentPlace,
    private readonly filters: ScopeFilters,
  ) {}

  async filter(): Promise<ScopeFilter> {
    return this.filters.filterFor(this.settings.current().scope, await this.places.now());
  }
}
