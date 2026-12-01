import { isBlank } from "./blank-text.ts";
import type { AcceptedMessage } from "./accepted-message.ts";
import type { CurrentScope } from "./current-scope.ts";
import type { DraftReader } from "./draft-reader.ts";
import type { DraftWriter } from "./draft-writer.ts";
import type { Prompt } from "./prompt.ts";
import type { Restorer } from "./restorer.ts";
import type { SessionKind } from "./session-kind.ts";
import type { StashNotices } from "./stash-notices.ts";
import type { Switch } from "./switch.ts";

export class AutoRestore {
  constructor(
    private readonly autoRestore: Switch,
    private readonly prompt: Prompt,
    private readonly restorer: Restorer,
    private readonly reader: DraftReader,
    private readonly writer: DraftWriter,
    private readonly scope: CurrentScope,
    private readonly kind: SessionKind,
    private readonly notices: Pick<StashNotices, "notRemoved">,
  ) {}

  async afterMessage(message: AcceptedMessage): Promise<void> {
    if (!this.autoRestore.isOn()) return;
    if (!this.kind.isInteractiveMain()) return;
    if (message.role !== "user") return;
    if (message.fromAgent) return;
    if (!message.mainAgent) return;
    if (!isBlank(this.prompt.text())) return;
    const filter = await this.scope.filter();
    if (!isBlank(this.prompt.text())) return;
    const [draft] = this.reader.list(filter, 1);
    if (draft === undefined) return;
    this.restorer.intoBlankPrompt(draft.text);
    const removal = this.writer.remove([draft.id]);
    if ("failed" in removal) this.notices.notRemoved(removal.failed);
  }
}
