import type { NewestRestore, NewestRestored } from "../../src/newest-restore.ts";

export class NewestRestoreSpy implements NewestRestore {
  asked = 0;

  constructor(private readonly answer: NewestRestored) {}

  async intoBlankPrompt(): Promise<NewestRestored> {
    this.asked += 1;
    return this.answer;
  }
}
