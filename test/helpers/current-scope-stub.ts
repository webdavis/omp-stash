import type { CurrentScope } from "../../src/draft/current-scope.ts";
import type { ScopeFilter } from "../../src/draft/scope.ts";

export class CurrentScopeStub implements CurrentScope {
  constructor(public scope: ScopeFilter) {}

  async filter(): Promise<ScopeFilter> {
    return this.scope;
  }
}
