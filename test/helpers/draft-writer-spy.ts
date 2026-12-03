import type { Draft, NewDraft } from "../../src/stash/draft.ts";
import type { DraftWriter } from "../../src/stash/draft-writer.ts";
import type { AddResult, RemoveResult } from "../../src/stash/store-result.ts";

export class DraftWriterSpy implements DraftWriter {
  readonly messages: string[] = [];
  readonly drafts: NewDraft[] = [];
  readonly removals: (readonly Draft[])[] = [];

  constructor(
    private readonly added: AddResult,
    private readonly removed: RemoveResult,
    private readonly journal: string[] = [],
  ) {}

  add(draft: NewDraft): AddResult {
    this.messages.push(`add ${draft.text}`);
    this.drafts.push(draft);
    this.journal.push(`add ${draft.text}`);
    return this.added;
  }

  remove(drafts: readonly Draft[]): RemoveResult {
    this.removals.push(drafts);
    const ids = drafts.map((draft) => draft.id).join(",");
    this.messages.push(`remove ${ids}`);
    this.journal.push(`remove ${ids}`);
    return this.removed;
  }
}
