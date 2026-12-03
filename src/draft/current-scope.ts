import type { ScopeFilter } from "./scope.ts";

export interface CurrentScope {
  filter(): Promise<ScopeFilter>;
}
