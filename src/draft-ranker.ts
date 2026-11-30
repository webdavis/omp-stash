import type { Draft } from "./draft.ts";

export interface DraftRanker {
  rank(drafts: Draft[], query: string): Draft[];
}
