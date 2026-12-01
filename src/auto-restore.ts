import type { AcceptedMessage } from "./accepted-message.ts";
import { isBlank } from "./blank-text.ts";
import type { NewestRestore } from "./newest-restore.ts";
import type { Prompt } from "./prompt.ts";
import type { SessionKind } from "./session-kind.ts";
import type { Switch } from "./switch.ts";

export class AutoRestore {
  constructor(
    private readonly autoRestore: Switch,
    private readonly prompt: Prompt,
    private readonly newest: NewestRestore,
    private readonly kind: SessionKind,
  ) {}

  async afterMessage(message: AcceptedMessage): Promise<void> {
    if (!this.autoRestore.isOn()) return;
    if (!this.kind.isInteractiveMain()) return;
    if (message.role !== "user") return;
    if (message.fromAgent) return;
    if (!message.mainAgent) return;
    if (!isBlank(this.prompt.text())) return;
    await this.newest.intoBlankPrompt();
  }
}
