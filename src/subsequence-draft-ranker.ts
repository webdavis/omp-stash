import type { DraftRanker } from "./draft-ranker.ts";
import type { Draft } from "./draft.ts";

export class SubsequenceDraftRanker implements DraftRanker {
  rank(drafts: Draft[], query: string): Draft[] {
    return drafts;
  }
}
