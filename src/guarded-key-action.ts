import type { KeyAction } from "./key-action.ts";
import type { SessionKind } from "./session-kind.ts";

export class GuardedKeyAction implements KeyAction {
  constructor(
    private readonly action: KeyAction,
    private readonly kind: SessionKind,
  ) {}

  async run(): Promise<void> {
    await this.action.run();
  }
}
