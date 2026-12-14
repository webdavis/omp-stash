import type { PromptStash, PutOutcome } from "../../src/stash/prompt-stash.ts";

export class PromptStashSpy implements PromptStash {
  readonly messages: string[] = [];

  constructor(
    private readonly outcome: PutOutcome = "stashed",
    private readonly journal: string[] = [],
  ) {}

  async put(): Promise<PutOutcome> {
    this.messages.push("put");
    this.journal.push("put");
    return this.outcome;
  }
}
