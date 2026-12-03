import type { AcceptedMessage } from "./accepted-message.ts";
import { isBlank } from "../draft/blank-text.ts";
import type { DraftRestore } from "../stash/draft-restore.ts";
import type { Prompt } from "../stash/prompt.ts";
import type { Switch } from "../settings/switch.ts";

export class AutoRestore {
  constructor(
    private readonly autoRestore: Switch,
    private readonly prompt: Prompt,
    private readonly drafts: DraftRestore,
  ) {}

  async afterMessage(message: AcceptedMessage): Promise<void> {
    if (!this.autoRestore.isOn()) return;
    if (message.role !== "user") return;
    if (message.fromAgent) return;
    if (!isBlank(this.prompt.text())) return;
    await this.drafts.newestIntoBlankPrompt();
  }
}
