import type { CurrentPlace } from "./current-place.ts";
import type { ScopeFilters } from "./scope-filters.ts";
import type { Settings } from "./settings.ts";

export class SettingScope {
  constructor(
    private readonly settings: Settings,
    private readonly places: CurrentPlace,
    private readonly filters: ScopeFilters,
  ) {}
}
