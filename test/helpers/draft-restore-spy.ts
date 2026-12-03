import type { Draft } from "../../src/draft/draft.ts";
import type { ChosenOutcome, DraftRestore, NewestOutcome, RestoreHow } from "../../src/stash/draft-restore.ts";

export class DraftRestoreSpy implements DraftRestore {
  readonly messages: string[] = [];
  readonly chosenDrafts: Draft[] = [];

  constructor(
    private readonly newest: NewestOutcome = "restored",
    private readonly journal: string[] = [],
    private readonly chosenOutcome: ChosenOutcome = "removed",
  ) {}

  async newestIntoBlankPrompt(): Promise<NewestOutcome> {
    this.record("newestIntoBlankPrompt");
    return this.newest;
  }

  chosen(draft: Draft, how: RestoreHow): ChosenOutcome {
    this.chosenDrafts.push(draft);
    this.record(`${how} ${draft.id}`);
    return this.chosenOutcome;
  }

  private record(message: string): void {
    this.messages.push(message);
    this.journal.push(message);
  }
}
