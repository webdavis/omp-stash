import type { ScopeFilter } from "../../src/draft/scope.ts";
import { CurrentScopeStub } from "./current-scope-stub.ts";

export class GatedScopeStub extends CurrentScopeStub {
  asked = 0;

  constructor(
    scope: ScopeFilter,
    private readonly gates: Promise<ScopeFilter>[],
  ) {
    super(scope);
  }

  override async filter(): Promise<ScopeFilter> {
    this.asked += 1;
    return this.gates.shift() ?? super.filter();
  }
}
