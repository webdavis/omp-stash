import type { NewDraft } from "../../src/draft.ts";
import type { DraftWriter } from "../../src/draft-writer.ts";
import type { AddResult, RemoveResult } from "../../src/store-result.ts";

export class DraftWriterSpy implements DraftWriter {
  readonly messages: string[] = [];
  readonly drafts: NewDraft[] = [];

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

  remove(ids: number[]): RemoveResult {
    this.messages.push(`remove ${ids.join(",")}`);
    this.journal.push(`remove ${ids.join(",")}`);
    return this.removed;
  }
}
