import type { Draft } from "../stash/draft.ts";

export interface DraftRanker {
  rank(drafts: Draft[], query: string): Draft[];
}
