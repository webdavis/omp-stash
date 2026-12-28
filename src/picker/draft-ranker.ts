import type { Draft } from "../draft/draft.ts";

export type Ranked = { draft: Draft; hits: number[] };

export interface DraftRanker {
  rank(drafts: Draft[], query: string): Ranked[];
}
