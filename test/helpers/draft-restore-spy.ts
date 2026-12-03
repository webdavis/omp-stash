import type { Draft } from "../../src/draft/draft.ts";
import type { DraftRestore, NewestOutcome, RestoreHow } from "../../src/stash/draft-restore.ts";

export class DraftRestoreSpy implements DraftRestore {
  readonly messages: string[] = [];
  readonly chosenDrafts: Draft[] = [];

  constructor(
    private readonly newest: NewestOutcome = "restored",
    private readonly journal: string[] = [],
  ) {}

  async newestIntoBlankPrompt(): Promise<NewestOutcome> {
    this.record("newestIntoBlankPrompt");
    return this.newest;
  }

  chosen(draft: Draft, how: RestoreHow): void {
    this.chosenDrafts.push(draft);
    this.record(`${how} ${draft.id}`);
  }

  private record(message: string): void {
    this.messages.push(message);
    this.journal.push(message);
  }
}
