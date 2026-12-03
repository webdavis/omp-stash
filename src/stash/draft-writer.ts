import type { Draft, NewDraft } from "./draft.ts";
import type { AddResult, RemoveResult } from "./store-result.ts";

export interface DraftWriter {
  add(draft: NewDraft): AddResult;
  remove(drafts: readonly Draft[]): RemoveResult;
}
