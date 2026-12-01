import type { NewDraft } from "./draft.ts";
import type { DraftWriter } from "./draft-writer.ts";
import type { StoreObserver } from "./store-observer.ts";
import type { AddResult, RemoveResult } from "./store-result.ts";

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

  remove(ids: number[]): RemoveResult {
    const result = this.writer.remove(ids);
    if ("removed" in result) void this.observer.changed();
    return result;
  }
}
