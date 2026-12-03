import type { Draft } from "../../src/draft.ts";
import type { DraftRestore, NewestOutcome, RestoreHow } from "../../src/draft-restore.ts";

export class DraftRestoreSpy implements DraftRestore {
  readonly messages: string[] = [];

  constructor(
    private readonly newest: NewestOutcome = "restored",
    private readonly journal: string[] = [],
  ) {}

  async newestIntoBlankPrompt(): Promise<NewestOutcome> {
    this.record("newestIntoBlankPrompt");
    return this.newest;
  }

  chosen(draft: Draft, how: RestoreHow): void {
    this.record(`${how} ${draft.id}`);
  }

  private record(message: string): void {
    this.messages.push(message);
    this.journal.push(message);
  }
}
