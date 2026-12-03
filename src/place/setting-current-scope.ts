import type { CurrentPlace } from "./current-place.ts";
import type { CurrentScope } from "../stash/current-scope.ts";
import { filterFor, type ScopeFilter } from "../stash/scope.ts";
import type { Settings } from "../settings/settings.ts";

export class SettingCurrentScope implements CurrentScope {
  constructor(
    private readonly settings: Settings,
    private readonly places: CurrentPlace,
  ) {}

  async filter(): Promise<ScopeFilter> {
    return filterFor(this.settings.current().scope, await this.places.now());
  }
}
