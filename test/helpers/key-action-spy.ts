import type { KeyAction } from "../../src/key-action.ts";

export class KeyActionSpy implements KeyAction {
  readonly messages: string[] = [];

  constructor(private readonly journal: string[] = []) {}

  async run(): Promise<void> {
    this.messages.push("run");
    this.journal.push("run");
  }
}
