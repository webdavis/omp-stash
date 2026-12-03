import type { Draft, NewDraft } from "../draft/draft.ts";
import type { DraftWriter } from "../draft/draft-writer.ts";
import type { StoreObserver } from "./store-observer.ts";
import type { AddResult, RemoveResult } from "../draft/store-result.ts";

export class NotifyingDraftWriter implements DraftWriter {
  constructor(
    private readonly writer: Pick<DraftWriter, "add" | "remove">,
    private readonly observer: StoreObserver,
  ) {}

  add(draft: NewDraft): AddResult {
    const result = this.writer.add(draft);
    if ("stashed" in result) void this.observer.changed();
    return result;
  }

  remove(drafts: readonly Draft[]): RemoveResult {
    const result = this.writer.remove(drafts);
    if ("removed" in result) void this.observer.changed();
    return result;
  }
}
