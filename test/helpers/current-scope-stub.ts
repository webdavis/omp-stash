import type { CurrentScope } from "../../src/current-scope.ts";
import type { ScopeFilter } from "../../src/scope.ts";

export class CurrentScopeStub implements CurrentScope {
  constructor(private readonly scope: ScopeFilter) {}

  async filter(): Promise<ScopeFilter> {
    return this.scope;
  }
}
