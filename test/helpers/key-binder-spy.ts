import type { KeyAction } from "../../src/keys/key-action.ts";
import type { KeyBinder } from "../../src/keys/key-binder.ts";

export class KeyBinderSpy implements KeyBinder {
  readonly messages: string[] = [];
  readonly actions: KeyAction[] = [];

  bind(key: string, action: KeyAction): void {
    this.messages.push(`bind ${key}`);
    this.actions.push(action);
  }
}
