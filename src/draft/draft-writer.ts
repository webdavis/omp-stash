import type { Draft, NewDraft } from "./draft.ts";
import type { AddResult, RemoveResult, UpdateResult } from "./store-result.ts";

export interface DraftWriter {
  add(draft: NewDraft): AddResult;
  remove(drafts: readonly Draft[]): RemoveResult;
  update(draft: Draft, text: string): UpdateResult;
}
