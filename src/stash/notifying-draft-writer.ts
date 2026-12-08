import type { Draft, NewDraft } from "../draft/draft.ts";
import type { DraftWriter } from "../draft/draft-writer.ts";
import type { StoreObserver } from "./store-observer.ts";
import type { AddResult, RemoveResult, UpdateResult } from "../draft/store-result.ts";

export class NotifyingDraftWriter implements DraftWriter {
  constructor(
    private readonly writer: DraftWriter,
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

  update(draft: Draft, text: string): UpdateResult {
    const result = this.writer.update(draft, text);
    if ("updated" in result) void this.observer.changed();
    return result;
  }
}
