import type { Draft } from "../draft/draft.ts";

export interface DraftRanker {
  rank(drafts: Draft[], query: string): Draft[];
}
