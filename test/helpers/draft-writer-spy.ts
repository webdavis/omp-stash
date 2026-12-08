import type { Draft, NewDraft } from "../../src/draft/draft.ts";
import type { DraftWriter } from "../../src/draft/draft-writer.ts";
import type { AddResult, RemoveResult, UpdateResult } from "../../src/draft/store-result.ts";

export class DraftWriterSpy implements DraftWriter {
  readonly messages: string[] = [];
  readonly drafts: NewDraft[] = [];
  readonly removals: (readonly Draft[])[] = [];

  constructor(
    private readonly added: AddResult,
    private readonly removed: RemoveResult,
    private readonly journal: string[] = [],
    private readonly updated: UpdateResult = { updated: 1 },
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

  update(draft: Draft, text: string): UpdateResult {
    this.messages.push(`update ${draft.id} ${text}`);
    this.journal.push(`update ${draft.id} ${text}`);
    return this.updated;
  }
}
