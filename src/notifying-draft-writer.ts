import type { NewDraft } from "./draft.ts";
import type { DraftWriter } from "./draft-writer.ts";
import type { StoreObserver } from "./store-observer.ts";
import type { AddResult } from "./store-result.ts";

export class NotifyingDraftWriter implements Pick<DraftWriter, "add"> {
  constructor(
    private readonly writer: Pick<DraftWriter, "add" | "remove">,
    private readonly observer: StoreObserver,
  ) {}

  add(draft: NewDraft): AddResult {
    const result = this.writer.add(draft);
    if ("stashed" in result) this.observer.changed();
    return result;
  }
}
