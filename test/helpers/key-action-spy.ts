import type { KeyAction } from "../../src/key-action.ts";

export class KeyActionSpy implements KeyAction {
  readonly messages: string[] = [];

  async run(): Promise<void> {
    this.messages.push("run");
  }
}
