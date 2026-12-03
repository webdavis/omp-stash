import type { CurrentScope } from "../../src/stash/current-scope.ts";
import type { ScopeFilter } from "../../src/stash/scope.ts";

export class CurrentScopeStub implements CurrentScope {
  constructor(public scope: ScopeFilter) {}

  async filter(): Promise<ScopeFilter> {
    return this.scope;
  }
}
