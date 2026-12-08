import type { Draft } from "../../src/draft/draft.ts";
import type { ChosenOutcome, DraftRestore, NewestOutcome, RestoreHow } from "../../src/stash/draft-restore.ts";

export class DraftRestoreSpy implements DraftRestore {
  readonly messages: string[] = [];
  readonly chosenDrafts: Draft[] = [];

  constructor(
    private readonly newestOutcome: NewestOutcome = "restored",
    private readonly journal: string[] = [],
    private readonly chosenOutcome: ChosenOutcome = "removed",
    private readonly newestDraft: Draft | undefined = undefined,
  ) {}

  async newest(): Promise<Draft | undefined> {
    this.record("newest");
    return this.newestDraft;
  }

  async newestIntoBlankPrompt(): Promise<NewestOutcome> {
    this.record("newestIntoBlankPrompt");
    return this.newestOutcome;
  }

  chosen(drafts: readonly Draft[], how: RestoreHow): ChosenOutcome {
    this.chosenDrafts.push(...drafts);
    this.record(`${how} ${drafts.map((draft) => draft.id).join(" ")}`);
    return this.chosenOutcome;
  }

  copied(drafts: readonly Draft[], how: RestoreHow): void {
    this.record(`copied ${how} ${drafts.map((draft) => draft.id).join(" ")}`);
  }

  private record(message: string): void {
    this.messages.push(message);
    this.journal.push(message);
  }
}
