import { isBlank } from "../draft/blank-text.ts";
import type { DraftRestore } from "./draft-restore.ts";
import type { KeyAction } from "../keys/key-action.ts";
import type { Prompt } from "./prompt.ts";
import type { PromptStash } from "./prompt-stash.ts";
import type { StashNotices } from "./stash-notices.ts";

export class SwapKeyAction implements KeyAction {
  constructor(
    private readonly prompt: Prompt,
    private readonly stash: PromptStash,
    private readonly drafts: DraftRestore,
    private readonly notices: Pick<StashNotices, "nothingStashed" | "draftNotRemovedAsSeen">,
  ) {}

  async run(): Promise<void> {
    if (isBlank(this.prompt.text())) await this.restore();
    else await this.swap();
  }

  private async restore(): Promise<void> {
    if ((await this.drafts.newestIntoBlankPrompt()) === "nothing stashed") this.notices.nothingStashed();
  }

  private async swap(): Promise<void> {
    const previous = await this.drafts.newest();
    if ((await this.stash.put()) !== "stashed") return;
    this.prompt.replace("");
    if (previous === undefined) return;
    if (this.drafts.chosen([previous], "append") === "changed in stash") this.notices.draftNotRemovedAsSeen();
  }
}
