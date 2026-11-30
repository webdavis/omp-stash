import type { Draft } from "./draft.ts";
import type { ScopeFilter } from "./scope.ts";

export interface DraftReader {
  list(filter: ScopeFilter, limit?: number): Draft[];
  count(filter: ScopeFilter): number;
}
